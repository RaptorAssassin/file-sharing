"use client"

import { DownloadIcon, ExternalLinkIcon } from "lucide-react"
import type { Tables } from "@/lib/database.types"
import { getFileIcon } from "@/lib/file-icons"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"

type FileViewProps = {
  files: Tables<"files">[]
}

const PREVIEWABLE_MIME_PREFIXES = ["image/", "audio/", "video/", "text/"]
const PREVIEWABLE_MIME_TYPES = new Set(["application/pdf"])

function canOpenInBrowser(mimeType: string | null) {
  if (!mimeType) return false

  const normalized = mimeType.split(";")[0].trim().toLowerCase()

  return (
    PREVIEWABLE_MIME_PREFIXES.some((prefix) => normalized.startsWith(prefix)) ||
    PREVIEWABLE_MIME_TYPES.has(normalized)
  )
}

export function FileView({ files }: FileViewProps) {
  async function downloadSingleFile(
    fileUrl: string | null,
    fileName: string | null,
  ) {
    if (!fileUrl) return

    try {
      const response = await fetch(fileUrl)
      if (!response.ok) {
        throw new Error(`Download failed with status ${response.status}`)
      }

      const blob = await response.blob()
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = objectUrl
      link.download = fileName ?? "download"
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch (error) {
      console.error("Could not download file", error)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {files.map((file) => {
        const Icon = getFileIcon(file.file_name ?? "")

        return (
          <Card
            key={file.id}
            className="flex flex-row items-center justify-between gap-2 p-2"
          >
            <div className="flex items-center gap-2">
              <Icon className="size-4" />
              <span>{file.file_name}</span>
            </div>
            <div className="flex items-center gap-2">
              {file.url && canOpenInBrowser(file.mime_type) && (
                <Link
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({
                    variant: "outline",
                    size: "icon",
                  })}
                  aria-label={`Open ${file.file_name ?? "file"} in new tab`}
                >
                  <ExternalLinkIcon />
                </Link>
              )}
              <Button
                className=""
                type="button"
                onClick={() => downloadSingleFile(file.url, file.file_name)}
                variant="outline"
                aria-label={`Download ${file.file_name ?? "file"}`}
                disabled={!file.url}
              >
                <DownloadIcon />
              </Button>
            </div>
          </Card>
        )
      })}
    </div>
  )
}
