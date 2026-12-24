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
    <div className="flex flex-col gap-3">
      {files.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          No files in this share.
        </p>
      ) : (
        files.map((file) => {
          const Icon = getFileIcon(file.file_name ?? "")

          return (
            <Card
              key={file.id}
              className="flex flex-row items-center justify-between gap-3 p-3 sm:p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Icon className="size-4" />
                </div>
                <span
                  className="truncate text-sm font-medium sm:text-base"
                  title={file.file_name ?? undefined}
                >
                  {file.file_name ?? "Unnamed file"}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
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
                    title="Open in new tab"
                  >
                    <ExternalLinkIcon />
                  </Link>
                )}
                <Button
                  type="button"
                  onClick={() => downloadSingleFile(file.url, file.file_name)}
                  variant="outline"
                  className="px-2.5"
                  aria-label={`Download ${file.file_name ?? "file"}`}
                  disabled={!file.url}
                >
                  <DownloadIcon />
                  <span className="hidden sm:inline">Download</span>
                </Button>
              </div>
            </Card>
          )
        })
      )}
    </div>
  )
}
