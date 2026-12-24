"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Upload } from "lucide-react"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { saveShareHistory } from "@/lib/share-history"
import {
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_FILES,
  type PreparedUpload,
  type UploadFileInfo,
  type UploadedFile,
} from "@/lib/upload"
import { cn } from "@/lib/utils"

type FileUploadDropzoneProps = {
  name?: string
  multiple?: boolean
  prepareUpload: (files: UploadFileInfo[]) => Promise<PreparedUpload[]>
  completeUpload: (files: UploadedFile[]) => Promise<string>
  className?: string
}

function hasFiles(event: React.DragEvent) {
  return Array.from(event.dataTransfer.types).includes("Files")
}

export function FileUploadDropzone({
  name = "files",
  multiple = true,
  prepareUpload,
  completeUpload,
  className,
}: FileUploadDropzoneProps) {
  const router = useRouter()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const dragDepth = React.useRef(0)
  const lastDropTime = React.useRef(0)
  const isUploadingRef = React.useRef(false)
  const [isDragging, setIsDragging] = React.useState(false)
  const [isUploading, setIsUploading] = React.useState(false)

  async function triggerUpload(fileList: FileList | null) {
    const files = Array.from(fileList ?? [])
    if (files.length === 0 || isUploadingRef.current) return

    const totalBytes = files.reduce((total, file) => total + file.size, 0)
    if (files.length > MAX_UPLOAD_FILES || totalBytes > MAX_UPLOAD_BYTES) {
      toast.error("Upload failed", {
        description: `You can upload up to ${MAX_UPLOAD_FILES} files (${MAX_UPLOAD_BYTES / (1024 * 1024)} MB total).`,
      })
      return
    }

    isUploadingRef.current = true
    setIsUploading(true)

    try {
      const preparedUploads = await prepareUpload(
        files.map((file) => ({
          name: file.name,
          type: file.type,
          size: file.size,
        })),
      )

      const uploadedFiles = await Promise.all(
        files.map(async (file, index) => {
          const prepared = preparedUploads[index]
          if (!prepared) throw new Error("Missing upload target")

          const response = await fetch(prepared.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": prepared.contentType },
            body: file,
          })

          if (!response.ok) {
            throw new Error(`Upload failed with status ${response.status}`)
          }

          return {
            key: prepared.key,
            name: file.name,
            type: file.type,
            size: file.size,
          }
        }),
      )

      const code = await completeUpload(uploadedFiles)
      saveShareHistory(code, "shared")
      router.push(`/${code}`)
    } catch (error) {
      console.error("Could not upload files", error)
      toast.error("Upload failed", {
        description: "Please try again.",
      })
    } finally {
      isUploadingRef.current = false
      setIsUploading(false)
    }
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
    if (isUploading || Date.now() - lastDropTime.current < 300) return
    inputRef.current?.click()
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Choose files or drag and drop them here"
      aria-busy={isUploading}
      aria-disabled={isUploading}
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
        "flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-border bg-muted/30 px-4 py-10 text-center transition-colors outline-none hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-6 sm:py-14",
        isDragging && "border-primary bg-primary/5 hover:bg-primary/5",
        isUploading && "cursor-wait",
        className,
      )}
    >
      <div className="flex size-11 items-center justify-center rounded-full bg-background ring-1 ring-border">
        <Upload className="size-5 text-muted-foreground" aria-hidden="true" />
      </div>
      <p className="text-sm font-medium sm:text-base">
        {isUploading ? "Uploading files..." : "Drag and drop files here"}
      </p>
      <p className="text-xs text-muted-foreground sm:text-sm">
        {isUploading ? "Please wait." : "or click to browse"}
      </p>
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
