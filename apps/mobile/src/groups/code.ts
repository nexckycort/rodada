const CODE_LENGTH = 8

export const normalizeCode = (text: string) =>
  text.toUpperCase().replace(/[^A-Z0-9]/g, '')

export const spellCode = (text: string) =>
  normalizeCode(text).split('').join(' ')

export const isCompleteCode = (text: string) =>
  normalizeCode(text).length === CODE_LENGTH

export const formatCode = (text: string) => {
  const code = normalizeCode(text).slice(0, CODE_LENGTH)
  return code.length > 4 ? `${code.slice(0, 4)}-${code.slice(4)}` : code
}
