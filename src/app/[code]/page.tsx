import { Suspense } from "react"
import { cookies, headers } from "next/headers"
import { createClient } from "../../../utils/supabase/server"
import { FileView } from "@/components/file-view"
import { ShareLink } from "@/components/share-link"
import { Card } from "@/components/ui/card"
import { HomeIcon } from "lucide-react"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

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
      <div className="h-full w-full">
        Files not available. The code might be expired.
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <h1 className="text-center text-3xl font-bold">Shared Files</h1>
      <Card className="p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex shrink-0 flex-col gap-1 sm:border-r sm:border-border sm:pr-6">
            <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Share code
            </span>
            <span className="font-mono text-2xl font-semibold tracking-[0.2em]">
              {code}
            </span>
          </div>
          <ShareLink url={shareUrl} />
        </div>
      </Card>
      <FileView files={files} />
    </div>
  )
}

export default function Files({ params }: PageProps<"/[code]">) {
  return (
    <main className="relative h-full w-full p-4 sm:p-10">
      <div className="absolute top-5 left-5">
        <Link href="/" className={buttonVariants()}>
          <HomeIcon />
          Home
        </Link>
      </div>
      <Suspense
        fallback={
          <div className="h-full w-full">
            <div className="mt-10">Loading files...</div>
          </div>
        }
      >
        <FilesContent params={params} />
      </Suspense>
    </main>
  )
}
