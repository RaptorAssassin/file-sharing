export const DEFAULT_CODE_LENGTH = 4
export const MIN_CODE_LENGTH = 1
export const MAX_CODE_LENGTH = 10

export function getCodeLength() {
  const length = Number(process.env.CODE_LENGTH)

  if (
    !process.env.CODE_LENGTH ||
    !Number.isInteger(length) ||
    length < MIN_CODE_LENGTH ||
    length > MAX_CODE_LENGTH
  ) {
    return DEFAULT_CODE_LENGTH
  }

  return length
}
