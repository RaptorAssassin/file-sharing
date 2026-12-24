"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  getShareHistory,
  pruneShareHistory,
  type ShareHistoryEntry,
} from "@/lib/share-history"
import { createClient } from "../../utils/supabase/client"

type ValidShareEntry = ShareHistoryEntry & {
  fileCount: number
}

type ShareListCardProps = {
  title: string
  shares: ValidShareEntry[]
}

function ShareListCard({ title, shares }: ShareListCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {shares.map((share) => (
          <Link
            key={share.code}
            href={`/${share.code}`}
            className="group flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-4 py-3 transition-colors outline-none hover:bg-muted/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-mono text-lg font-semibold tracking-[0.15em]">
                {share.code}
              </span>
              <span className="text-xs text-muted-foreground">
                {share.fileCount} {share.fileCount === 1 ? "file" : "files"}
              </span>
            </div>
            <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </CardContent>
    </Card>
  )
}

export function ShareHistory() {
  const [entries, setEntries] = useState<ValidShareEntry[]>([])

  useEffect(() => {
    let cancelled = false

    async function loadHistory() {
      const storedEntries = getShareHistory()
      if (storedEntries.length === 0) return

      const supabase = createClient()
      const codes = storedEntries.map((entry) => entry.code)
      const { data: shares, error: sharesError } = await supabase
        .from("shares")
        .select("id, code, expires_at")
        .in("code", codes)

      if (cancelled) return

      if (sharesError) {
        console.error("Could not validate share history", sharesError)
        return
      }

      const now = Date.now()
      const activeShares = (shares ?? []).filter(
        (share) =>
          !share.expires_at || new Date(share.expires_at).getTime() > now,
      )

      const shareIds = activeShares.map((share) => share.id)
      const fileCounts = new Map<string, number>()

      if (shareIds.length > 0) {
        const { data: files, error: filesError } = await supabase
          .from("files")
          .select("share_id")
          .in("share_id", shareIds)

        if (cancelled) return

        if (filesError) {
          console.error("Could not validate share history", filesError)
          return
        }

        for (const file of files ?? []) {
          fileCounts.set(
            file.share_id,
            (fileCounts.get(file.share_id) ?? 0) + 1,
          )
        }
      }

      const countsByCode = new Map<string, number>()
      for (const share of activeShares) {
        const fileCount = fileCounts.get(share.id) ?? 0
        if (fileCount > 0) {
          countsByCode.set(share.code, fileCount)
        }
      }

      pruneShareHistory(new Set(countsByCode.keys()))
      setEntries(
        storedEntries
          .filter((entry) => countsByCode.has(entry.code))
          .map((entry) => ({
            ...entry,
            fileCount: countsByCode.get(entry.code) ?? 0,
          })),
      )
    }

    loadHistory()

    return () => {
      cancelled = true
    }
  }, [])

  const sharedEntries = entries.filter((entry) => entry.shared)
  const receivedEntries = entries.filter((entry) => entry.received)

  if (sharedEntries.length === 0 && receivedEntries.length === 0) {
    return null
  }

  return (
    <>
      {sharedEntries.length > 0 && (
        <ShareListCard title="Shared Files" shares={sharedEntries} />
      )}
      {receivedEntries.length > 0 && (
        <ShareListCard title="Received Files" shares={receivedEntries} />
      )}
    </>
  )
}
