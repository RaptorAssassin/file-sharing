import { randomInt } from "node:crypto"
import { cookies } from "next/headers"
import { FileUploadDropzone } from "@/components/file-upload-dropzone"
import { createClient } from "../../utils/supabase/server"

type FileUploadFieldProps = {
  name?: string
  multiple?: boolean
  className?: string
}

export function FileUploadField(props: FileUploadFieldProps) {
  async function handleUpload(files: File[]) {
    "use server"

    const DEFAULT_CODE_LENGTH = 4
    const DEFAULT_EXPIRY_HOURS = 24
    const MAX_CODE_ATTEMPTS = 10

    function generateCode(
      length = Number(process.env.CODE_LENGTH) || DEFAULT_CODE_LENGTH,
    ) {
      return randomInt(0, 10 ** length)
        .toString()
        .padStart(length, "0")
    }

    async function generateShare() {
      const cookieStore = await cookies()
      const supabase = createClient(cookieStore)
      const expiryHours =
        Number(process.env.FILE_EXPIRY_HOURS) || DEFAULT_EXPIRY_HOURS
      const expiresAt = new Date(
        Date.now() + expiryHours * 60 * 60 * 1000,
      ).toISOString()

      for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
        const { data: share, error } = await supabase
          .from("shares")
          .insert({
            code: generateCode(),
            expires_at: expiresAt,
          })
          .select()
          .single()

        if (!error) return share
        if (error.code !== "23505") throw error
      }

      throw new Error("Could not allocate a unique share code")
    }

    async function uploadToCDN(
      file: File,
    ): Promise<{ id: string; url: string }> {
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch(
        `${process.env.HACKCLUB_CDN_BASE_URL}/upload`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.HACKCLUB_CDN_API_KEY}`,
          },
          body: formData,
        },
      )

      const { id, url } = await response.json()
      return { id, url }
    }

    console.log(
      "Upload triggered:",
      files.map((file) => file.name),
    )

    const share = await generateShare()
    const cookieStore = await cookies()
    const supabase = createClient(cookieStore)

    for (const file of files) {
      const { id: cdn_id, url } = await uploadToCDN(file)

      const { error } = await supabase.from("files").insert({
        share_id: share.id,
        cdn_id,
        url,
        file_name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
      })

      if (error) throw error
    }
  }

  return <FileUploadDropzone {...props} onUpload={handleUpload} />
}
