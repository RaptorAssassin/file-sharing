export type ShareHistoryKind = "shared" | "received"

export type ShareHistoryEntry = {
  code: string
  shared: boolean
  received: boolean
  savedAt: number
}

const STORAGE_KEY = "share-history"

export function getShareHistory(): ShareHistoryEntry[] {
  if (typeof window === "undefined") return []

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (!stored) return []

    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed)) return []

    return parsed.filter((entry): entry is ShareHistoryEntry => {
      if (typeof entry !== "object" || entry === null) return false

      const candidate = entry as Partial<ShareHistoryEntry>
      return (
        typeof candidate.code === "string" &&
        typeof candidate.shared === "boolean" &&
        typeof candidate.received === "boolean" &&
        typeof candidate.savedAt === "number"
      )
    })
  } catch (error) {
    console.error("Could not read share history", error)
    return []
  }
}

function writeShareHistory(entries: ShareHistoryEntry[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
  } catch (error) {
    console.error("Could not save share history", error)
  }
}

export function saveShareHistory(code: string, kind: ShareHistoryKind) {
  if (typeof window === "undefined") return

  const entries = getShareHistory()
  const existing = entries.find((entry) => entry.code === code)
  const updated: ShareHistoryEntry = {
    code,
    shared: existing?.shared || kind === "shared",
    received: existing?.received || kind === "received",
    savedAt: Date.now(),
  }

  writeShareHistory([
    updated,
    ...entries.filter((entry) => entry.code !== code),
  ])
}

export function pruneShareHistory(validCodes: Set<string>) {
  if (typeof window === "undefined") return

  const entries = getShareHistory()
  const nextEntries = entries.filter((entry) => validCodes.has(entry.code))
  if (nextEntries.length !== entries.length) {
    writeShareHistory(nextEntries)
  }
}
