"use server"

import { getCodeLength } from "@/lib/code-length"
import { isShareExpired } from "@/lib/share"
import { createAdminClient } from "@/lib/supabase-admin"

const CODE_PATTERN = /^\d{1,10}$/
const MAX_HISTORY_CODES = 50

export async function verifyShareCode(code: string) {
  if (
    typeof code !== "string" ||
    code.length !== getCodeLength() ||
    !CODE_PATTERN.test(code)
  ) {
    return false
  }

  const supabase = createAdminClient()
  const { data: share, error } = await supabase
    .from("shares")
    .select("expires_at")
    .eq("code", code)
    .maybeSingle()

  if (error) {
    console.error("Could not validate share code", error)
    return false
  }

  if (!share) return false

  return !isShareExpired(share.expires_at)
}

export async function getShareFileCounts(codes: string[]) {
  if (!Array.isArray(codes)) return []

  const uniqueCodes = Array.from(
    new Set(
      codes.filter(
        (code): code is string =>
          typeof code === "string" && CODE_PATTERN.test(code),
      ),
    ),
  ).slice(0, MAX_HISTORY_CODES)

  if (uniqueCodes.length === 0) return []

  const supabase = createAdminClient()
  const { data: shares, error: sharesError } = await supabase
    .from("shares")
    .select("id, code, expires_at")
    .in("code", uniqueCodes)

  if (sharesError) throw sharesError

  const activeShares = (shares ?? []).filter(
    (share) => !isShareExpired(share.expires_at),
  )

  if (activeShares.length === 0) return []

  const { data: files, error: filesError } = await supabase
    .from("files")
    .select("share_id")
    .in(
      "share_id",
      activeShares.map((share) => share.id),
    )

  if (filesError) throw filesError

  const fileCounts = new Map<string, number>()
  for (const file of files ?? []) {
    fileCounts.set(file.share_id, (fileCounts.get(file.share_id) ?? 0) + 1)
  }

  return activeShares.flatMap((share) => {
    const fileCount = fileCounts.get(share.id) ?? 0
    return fileCount > 0 ? [{ code: share.code, fileCount }] : []
  })
}
