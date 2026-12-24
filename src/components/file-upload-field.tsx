import { randomInt, randomUUID } from "node:crypto"
import { cookies } from "next/headers"
import { PutObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { getCodeLength } from "@/lib/code-length"
import { FileUploadDropzone } from "@/components/file-upload-dropzone"
import { getR2Client, getR2PublicUrl } from "@/lib/r2"
import {
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_FILES,
  type PreparedUpload,
  type UploadFileInfo,
  type UploadedFile,
} from "@/lib/upload"
import { createClient } from "../../utils/supabase/server"

const UPLOAD_URL_EXPIRY_SECONDS = 10 * 60
const UPLOAD_KEY_PATTERN =
  /^shares\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:\.[a-z0-9]{1,10})?$/

type FileUploadFieldProps = {
  name?: string
  multiple?: boolean
  className?: string
}

function validateFiles(files: UploadFileInfo[]) {
  if (files.length === 0 || files.length > MAX_UPLOAD_FILES) {
    throw new Error("Invalid number of files")
  }

  for (const file of files) {
    if (
      !file ||
      typeof file.name !== "string" ||
      file.name.length === 0 ||
      file.name.length > 255 ||
      typeof file.type !== "string" ||
      file.type.length > 255 ||
      !Number.isInteger(file.size) ||
      file.size < 0
    ) {
      throw new Error("Invalid file metadata")
    }
  }

  const totalBytes = files.reduce((total, file) => total + file.size, 0)
  if (totalBytes > MAX_UPLOAD_BYTES) {
    throw new Error("Files exceed upload size limit")
  }
}

export function FileUploadField(props: FileUploadFieldProps) {
  async function prepareUpload(
    files: UploadFileInfo[],
  ): Promise<PreparedUpload[]> {
    "use server"

    validateFiles(files)

    const bucket = process.env.R2_BUCKET_NAME
    if (!bucket) {
      throw new Error("Missing R2_BUCKET_NAME")
    }

    const r2 = getR2Client()

    return Promise.all(
      files.map(async (file) => {
        const extension =
          file.name.match(/\.[A-Za-z0-9]{1,10}$/)?.[0].toLowerCase() ?? ""
        const key = `shares/${randomUUID()}${extension}`
        const contentType = file.type || "application/octet-stream"

        const uploadUrl = await getSignedUrl(
          r2,
          new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            ContentType: contentType,
          }),
          {
            expiresIn: UPLOAD_URL_EXPIRY_SECONDS,
            signableHeaders: new Set(["content-type"]),
          },
        )

        return { key, uploadUrl, contentType }
      }),
    )
  }

  async function completeUpload(files: UploadedFile[]): Promise<string> {
    "use server"

    validateFiles(files)

    for (const file of files) {
      if (typeof file.key !== "string" || !UPLOAD_KEY_PATTERN.test(file.key)) {
        throw new Error("Invalid upload key")
      }
    }

    const DEFAULT_EXPIRY_HOURS = 24
    const MAX_CODE_ATTEMPTS = 10

    function generateCode(length: number) {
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
            code: generateCode(getCodeLength()),
            expires_at: expiresAt,
          })
          .select()
          .single()

        if (!error) return share
        if (error.code !== "23505") throw error
      }

      throw new Error("Could not allocate a unique share code")
    }

    const share = await generateShare()
    const cookieStore = await cookies()
    const supabase = createClient(cookieStore)

    for (const file of files) {
      const { error } = await supabase.from("files").insert({
        share_id: share.id,
        cdn_id: file.key,
        url: getR2PublicUrl(file.key),
        file_name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
      })

      if (error) throw error
    }

    return share.code
  }

  return (
    <FileUploadDropzone
      {...props}
      prepareUpload={prepareUpload}
      completeUpload={completeUpload}
    />
  )
}
