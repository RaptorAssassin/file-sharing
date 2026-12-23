"use client"

import * as React from "react"
import { Upload } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type FileUploadDropzoneProps = {
  name?: string
  multiple?: boolean
  onUpload: (files: File[]) => void
  className?: string
}

function hasFiles(event: React.DragEvent) {
  return Array.from(event.dataTransfer.types).includes("Files")
}

export function FileUploadDropzone({
  name = "files",
  multiple = true,
  onUpload,
  className,
}: FileUploadDropzoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const dragDepth = React.useRef(0)
  const lastDropTime = React.useRef(0)
  const [isDragging, setIsDragging] = React.useState(false)

  function triggerUpload(fileList: FileList | null) {
    const files = Array.from(fileList ?? [])
    if (files.length === 0) return

    // Upload is triggered as soon as files are selected or dropped.
    onUpload(files)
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
