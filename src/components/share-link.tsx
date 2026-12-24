"use client"

import { Share2Icon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

type ShareLinkProps = {
  url: string
}

export function ShareLink({ url }: ShareLinkProps) {
  async function shareCurrentUrl() {
    if (!url) return

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Shared Files",
          text: "Files shared with you",
          url,
        })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return
        }
        console.error("Could not open share menu", error)
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      toast.success("Link copied", { description: url })
    } catch (error) {
      console.error("Could not copy share link", error)
      toast.error("Could not share link", { description: url })
    }
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        Share link
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-9 min-w-0 flex-1 items-center rounded-lg border bg-muted/40 px-3 font-mono text-xs text-muted-foreground sm:text-sm">
          <span className="block truncate" title={url}>
            {url}
          </span>
        </div>
        <Button
          type="button"
          onClick={shareCurrentUrl}
          variant="outline"
          size="lg"
          className="shrink-0"
          aria-label="Share link"
          disabled={!url}
        >
          <Share2Icon />
          Share
        </Button>
      </div>
    </div>
  )
}
