import { S3Client } from "@aws-sdk/client-s3"

export function getR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID
  const accessKeyId = process.env.R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Missing Cloudflare R2 credentials")
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  })
}

export function getR2PublicUrl(key: string) {
  const baseUrl = process.env.R2_PUBLIC_URL

  if (!baseUrl) {
    throw new Error("Missing R2_PUBLIC_URL")
  }

  return `${baseUrl.replace(/\/+$/, "")}/${key}`
}
