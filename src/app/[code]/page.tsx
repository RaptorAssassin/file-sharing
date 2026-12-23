import { Suspense } from "react"
import { cookies } from "next/headers"
import { createClient } from "../../../utils/supabase/server"

async function FilesContent({ params }: Pick<PageProps<"/[code]">, "params">) {
  const { code } = await params
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data: share, error: shareError } = await supabase
    .from("shares")
    .select("id")
    .eq("code", code)
    .maybeSingle()

  const { data: files, error: filesError } = share
    ? await supabase.from("files").select().eq("share_id", share.id)
    : { data: null, error: null }

  const loadingFailed = Boolean(shareError || filesError || !share || !files)

  if (loadingFailed) {
    return <div className="h-full w-full">Loading files failed.</div>
  }

  return <div className="h-full w-full"></div>
}

export default function Files({ params }: PageProps<"/[code]">) {
  return (
    <main className="h-full w-full">
      <Suspense
        fallback={<div className="h-full w-full">Loading files...</div>}
      >
        <FilesContent params={params} />
      </Suspense>
    </main>
  )
}
