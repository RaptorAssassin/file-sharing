export const MAX_UPLOAD_FILES = 20
export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024

export type UploadFileInfo = {
  name: string
  type: string
  size: number
}

export type PreparedUpload = {
  key: string
  uploadUrl: string
  contentType: string
}

export type UploadedFile = UploadFileInfo & {
  key: string
}
