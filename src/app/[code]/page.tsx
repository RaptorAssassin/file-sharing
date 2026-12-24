import { Suspense } from "react"
import { cookies, headers } from "next/headers"
import { createClient } from "../../../utils/supabase/server"
import { FileView } from "@/components/file-view"
import { HomeButton } from "@/components/home-button"
import { ShareLink } from "@/components/share-link"
import { Card } from "@/components/ui/card"

async function FilesContent({ params }: Pick<PageProps<"/[code]">, "params">) {
  const { code } = await params
  const cookieStore = await cookies()
  const requestHeaders = await headers()
  const supabase = createClient(cookieStore)

  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host")
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http"
  const shareUrl = host ? `${protocol}://${host}/${code}` : ""

  const { data: share, error: shareError } = await supabase
    .from("shares")
    .select("id")
    .eq("code", code)
    .maybeSingle()

  const { data: files, error: filesError } = share
    ? await supabase.from("files").select().eq("share_id", share.id)
    : { data: null, error: null }

  if (shareError || filesError || !share || !files) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-center">
        <h1 className="text-xl font-semibold sm:text-2xl">
          Share not available
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground sm:text-base">
          This code is invalid or the files have expired.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Shared Files
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Open files in your browser or download them to your device.
        </p>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex shrink-0 flex-col gap-1 sm:border-r sm:border-border sm:pr-6">
            <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Share code
            </span>
            <span className="font-mono text-2xl font-semibold tracking-[0.2em] sm:text-3xl">
              {code}
            </span>
          </div>
          <ShareLink url={shareUrl} />
        </div>
      </Card>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Files
          </h2>
          <span className="text-xs text-muted-foreground sm:text-sm">
            {files.length} {files.length === 1 ? "file" : "files"}
          </span>
        </div>
        <FileView files={files} />
      </section>
    </div>
  )
}

export default function Files({ params }: PageProps<"/[code]">) {
  return (
    <main className="flex flex-1 flex-col px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 sm:gap-8">
        <header>
          <HomeButton />
        </header>
        <Suspense
          fallback={
            <div className="flex flex-1 items-center justify-center py-20 text-sm text-muted-foreground">
              Loading files...
            </div>
          }
        >
          <FilesContent params={params} />
        </Suspense>
      </div>
    </main>
  )
}
