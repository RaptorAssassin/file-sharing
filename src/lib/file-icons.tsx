import {
  AudioLinesIcon,
  CodeIcon,
  FileIcon,
  FolderArchiveIcon,
  ImageIcon,
  RectangleHorizontalPlayIcon,
  type LucideIcon,
} from "lucide-react"

function mapFileTypes(fileTypes: readonly string[], icon: LucideIcon) {
  return Object.fromEntries(
    fileTypes.map((fileType) => [fileType, icon] as const),
  )
}

export const FILE_ICONS: Record<string, LucideIcon> = {
  // Images
  ...mapFileTypes(
    [
      "png",
      "jpg",
      "jpeg",
      "webp",
      "gif",
      "svg",
      "raw",
      "avif",
      "heic",
      "heif",
      "tif",
      "tiff",
    ],
    ImageIcon,
  ),
  // Audio Files
  ...mapFileTypes(
    ["mp3", "wav", "m4a", "aac", "ogg", "oga", "opus", "flac"],
    AudioLinesIcon,
  ),
  // Videos
  ...mapFileTypes(
    ["mp4", "mov", "webm", "mkv", "avi"],
    RectangleHorizontalPlayIcon,
  ),
  // Code Files
  ...mapFileTypes(
    [
      "html",
      "htm",
      "css",
      "scss",
      "sass",
      "less",
      "js",
      "mjs",
      "cjs",
      "jsx",
      "ts",
      "mts",
      "cts",
      "tsx",
      "vue",
      "svelte",
      "astro",
      "php",
      "wasm",
      "py",
      "pyw",
      "ipynb",
      "java",
      "kt",
      "kts",
      "scala",
      "c",
      "h",
      "cpp",
      "cc",
      "cxx",
      "hpp",
      "cs",
      "fs",
      "vb",
      "go",
      "rs",
      "rb",
      "swift",
      "m",
      "mm",
      "dart",
      "lua",
      "r",
      "pl",
      "ex",
      "exs",
      "hs",
      "sh",
      "bash",
      "zsh",
      "bat",
      "cmd",
      "ps1",
      "sql",
      "graphql",
      "gql",
      "prisma",
      "json",
      "jsonc",
      "yaml",
      "yml",
      "toml",
      "xml",
      "ini",
      "cfg",
      "conf",
      "env",
    ],
    CodeIcon,
  ),
  // Other
  zip: FolderArchiveIcon,
  default: FileIcon,
}

export function getFileIcon(filename: string): LucideIcon {
  const dotIndex = filename.lastIndexOf(".")
  const extension =
    dotIndex >= 0 && dotIndex < filename.length - 1
      ? filename.slice(dotIndex + 1).toLowerCase()
      : ""

  return FILE_ICONS[extension] ?? FILE_ICONS.default
}
