export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export const CODE_LENGTH = 8

export const normalizeCode = (text: string) =>
  text.toUpperCase().replace(/[^A-Z0-9]/g, '')
