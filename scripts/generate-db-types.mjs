import { spawnSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const outputFile = path.join(root, "src", "lib", "database.types.ts")
const supabaseCli = path.join(
  root,
  "node_modules",
  "supabase",
  "dist",
  "supabase.js",
)

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return

  const contents = readFileSync(filePath, "utf8")

  for (const line of contents.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue

    const separator = trimmed.indexOf("=")
    if (separator === -1) continue

    const key = trimmed.slice(0, separator).trim()
    let value = trimmed.slice(separator + 1).trim()

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    if (!(key in process.env)) process.env[key] = value
  }
}

loadEnvFile(path.join(root, ".env.local"))
loadEnvFile(path.join(root, ".env"))

if (!existsSync(supabaseCli)) {
  console.error("Supabase CLI is not installed. Run `pnpm install` first.")
  process.exit(1)
}

function getProjectRef() {
  if (process.env.SUPABASE_DB_URL) return process.env.SUPABASE_DB_URL

  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!projectUrl) {
    console.error(
      "Set NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_DB_URL) before generating types.",
    )
    process.exit(1)
  }

  const hostname = new URL(projectUrl).hostname
  const ref = hostname.endsWith(".supabase.co")
    ? hostname.slice(0, -".supabase.co".length)
    : ""

  if (!/^[a-z0-9]{20}$/.test(ref)) {
    console.error(
      "Could not determine the Supabase project ref from NEXT_PUBLIC_SUPABASE_URL. Set SUPABASE_DB_URL to generate types for a self-hosted database.",
    )
    process.exit(1)
  }

  return ref
}

const target = getProjectRef()
const result = spawnSync(
  process.execPath,
  [supabaseCli, "gen", "types", "--schema", "public", `--remote=${target}`],
  {
    cwd: root,
    env: process.env,
    encoding: "utf8",
  },
)

if (result.error) {
  console.error(result.error.message)
  process.exit(1)
}

if (result.status !== 0) {
  process.stderr.write(result.stderr ?? "")
  console.error(
    "\nCould not generate database types. Log in once with `pnpm exec supabase login`, or set SUPABASE_ACCESS_TOKEN in .env, then run `pnpm db:types` again.",
  )
  process.exit(result.status || 1)
}

const rawOutput = result.stdout ?? ""
const start = rawOutput.indexOf("export type Json")
const output = start === -1 ? "" : rawOutput.slice(start).trimEnd()

if (!output || !output.includes("export type Database")) {
  process.stderr.write(result.stderr ?? "")
  console.error(
    "\nSupabase CLI did not return valid TypeScript types; the existing file was left untouched.",
  )
  process.exit(1)
}

writeFileSync(outputFile, `${output}\n`)
console.log("Updated src/lib/database.types.ts")
