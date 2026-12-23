"use client"

import * as React from "react"
import { randomInt } from "node:crypto"
import { cookies } from "next/headers"
import { Upload } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { createClient } from "../../utils/supabase/server"

type FileUploadFieldProps = {
  name?: string
  multiple?: boolean
  className?: string
}

function hasFiles(event: React.DragEvent) {
  return Array.from(event.dataTransfer.types).includes("Files")
}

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

export function FileUploadField({
  name = "files",
  multiple = true,
  className,
}: FileUploadFieldProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const dragDepth = React.useRef(0)
  const lastDropTime = React.useRef(0)
  const [isDragging, setIsDragging] = React.useState(false)

  function triggerUpload(fileList: FileList | null) {
    const files = Array.from(fileList ?? [])
    if (files.length === 0) return

    // Upload is triggered as soon as files are selected or dropped.
    handleUpload(files)
  }

  function handleDragEnter(event: React.DragEvent<HTMLDivElement>) {
    if (!hasFiles(event)) return
    event.preventDefault()
    event.stopPropagation()
    dragDepth.current += 1
    setIsDragging(true)
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    if (!hasFiles(event)) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = "copy"
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault()
    event.stopPropagation()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setIsDragging(false)
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault()
    event.stopPropagation()
    lastDropTime.current = Date.now()
    dragDepth.current = 0
    setIsDragging(false)

    triggerUpload(event.dataTransfer.files)
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    triggerUpload(event.target.files)
    event.target.value = ""
  }

  function openFilePicker() {
    // Some browsers fire a click after a drop, which would open the picker.
    if (Date.now() - lastDropTime.current < 300) return
    inputRef.current?.click()
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Choose files or drag and drop them here"
      onClick={openFilePicker}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          openFilePicker()
        }
      }}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-6 py-8 text-center transition-colors outline-none hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
        isDragging && "border-primary bg-primary/5 hover:bg-primary/5",
        className,
      )}
    >
      <Upload className="size-6 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm font-medium">Drag and drop files here</p>
      <p className="text-sm text-muted-foreground">or click to browse</p>
      <Input
        ref={inputRef}
        type="file"
        name={name}
        multiple={multiple}
        aria-label="Upload files"
        className="hidden"
        onClick={(event) => event.stopPropagation()}
        onChange={handleFileChange}
      />
    </div>
  )
}
