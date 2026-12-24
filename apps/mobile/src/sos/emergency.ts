const EUROPE_AND_GSM = '112'

const NATIONAL: Record<string, string> = {
  CO: '123',
  AR: '911',
  CA: '911',
  CR: '911',
  DO: '911',
  EC: '911',
  HN: '911',
  MX: '911',
  PA: '911',
  PY: '911',
  SV: '911',
  US: '911',
  UY: '911',
  VE: '911',
}

export const emergencyNumber = (region: string | null) =>
  (region === null ? undefined : NATIONAL[region]) ?? EUROPE_AND_GSM

const MIN_DIGITS = 7

export const cleanPhone = (text: string) => {
  const digits = text.replace(/\D/g, '')
  if (digits.length < MIN_DIGITS) return null
  return text.trim().startsWith('+') ? `+${digits}` : digits
}

const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/

export const cleanEmail = (text: string) => {
  const email = text.trim().toLowerCase()
  return EMAIL.test(email) ? email : null
}

export const mapsUrl = (position: { lat: number; lon: number }) =>
  `https://maps.google.com/?q=${position.lat.toFixed(6)},${position.lon.toFixed(6)}`
