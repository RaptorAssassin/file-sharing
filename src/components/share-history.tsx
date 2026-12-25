"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getShareFileCounts } from "@/lib/share-actions"
import {
  getShareHistory,
  pruneShareHistory,
  type ShareHistoryEntry,
} from "@/lib/share-history"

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

      try {
        const counts = await getShareFileCounts(
          storedEntries.map((entry) => entry.code),
        )

        if (cancelled) return

        const countsByCode = new Map(
          counts.map(({ code, fileCount }) => [code, fileCount]),
        )

        pruneShareHistory(new Set(countsByCode.keys()))
        setEntries(
          storedEntries
            .filter((entry) => countsByCode.has(entry.code))
            .map((entry) => ({
              ...entry,
              fileCount: countsByCode.get(entry.code) ?? 0,
            })),
        )
      } catch (error) {
        if (!cancelled) {
          console.error("Could not validate share history", error)
        }
      }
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
