import type { Money } from '@rodada/core'

export const UNIT_SYSTEMS = ['metric', 'imperial'] as const

export type UnitSystem = (typeof UNIT_SYSTEMS)[number]

const KM_PER_MI = 1.609344

const FT_PER_M = 3.28084

const numberFormats = new Map<string, Intl.NumberFormat>()

const numberFormat = (locale: string, digits: number) => {
  const key = `${locale}:${digits}`
  const cached = numberFormats.get(key)
  if (cached) return cached
  const created = new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  numberFormats.set(key, created)
  return created
}

export const formatNumber = (value: number, locale: string, digits = 0) =>
  numberFormat(locale, digits).format(value)

export const distanceValue = (meters: number, units: UnitSystem) =>
  units === 'imperial' ? meters / 1000 / KM_PER_MI : meters / 1000

export const distanceUnit = (units: UnitSystem) =>
  units === 'imperial' ? 'mi' : 'km'

export const formatDistance = (
  meters: number,
  locale: string,
  units: UnitSystem
) => {
  const value = distanceValue(meters, units)
  const digits = value >= 100 ? 0 : value >= 10 ? 1 : 2
  return `${formatNumber(value, locale, digits)} ${distanceUnit(units)}`
}

export const formatRoundDistance = (
  meters: number,
  locale: string,
  units: UnitSystem
) =>
  `${formatNumber(distanceValue(meters, units), locale)} ${distanceUnit(units)}`

export const speedValue = (kmh: number, units: UnitSystem) =>
  units === 'imperial' ? kmh / KM_PER_MI : kmh

export const speedUnit = (units: UnitSystem) =>
  units === 'imperial' ? 'mph' : 'km/h'

export const formatSpeed = (
  kmh: number,
  locale: string,
  units: UnitSystem,
  digits = 1
) =>
  `${formatNumber(speedValue(kmh, units), locale, digits)} ${speedUnit(units)}`

export const formatAltitude = (
  meters: number,
  locale: string,
  units: UnitSystem
) =>
  units === 'imperial'
    ? `${formatNumber(meters * FT_PER_M, locale)} ft`
    : `${formatNumber(meters, locale)} m`

export const formatDuration = (seconds: number) => {
  const total = Math.max(0, Math.round(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  if (hours > 0) return minutes > 0 ? `${hours} h ${minutes} min` : `${hours} h`
  if (minutes > 0) return `${minutes} min`
  return `${total} s`
}

export const formatClock = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const secs = String(total % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${minutes}:${secs}` : `${minutes}:${secs}`
}

export const parseDecimal = (text: string) => {
  const normalized = text.trim().replace(/\s/g, '').replace(',', '.')
  if (normalized === '') return null
  const value = Number(normalized)
  return Number.isFinite(value) ? value : null
}

export const parseAmount = (text: string) => {
  const compact = text.replace(/[^\d.,-]/g, '')
  const separators = compact.match(/[.,]/g) ?? []
  const last = separators.at(-1)
  if (last === undefined) return parseDecimal(compact)
  const decimals = compact.length - compact.lastIndexOf(last) - 1
  const grouped =
    separators.every((separator) => separator === last) &&
    (separators.length > 1 || decimals === 3)
  if (grouped) return parseDecimal(compact.replaceAll(last, ''))
  const whole = compact.slice(0, compact.lastIndexOf(last))
  return parseDecimal(
    `${whole.replace(/[.,]/g, '')}.${compact.slice(compact.lastIndexOf(last) + 1)}`
  )
}

const ZERO_DECIMAL_CURRENCIES = new Set(['COP', 'CLP', 'PYG', 'CRC'])

const currencyFormats = new Map<string, Intl.NumberFormat>()

const currencyFormat = (locale: string, currency: string) => {
  const key = `${locale}:${currency}`
  const cached = currencyFormats.get(key)
  if (cached) return cached
  const digits = ZERO_DECIMAL_CURRENCIES.has(currency) ? 0 : 2
  const created = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  currencyFormats.set(key, created)
  return created
}

export const formatMoney = (money: Money, locale: string) =>
  currencyFormat(locale, money.currency).format(money.amount)

const CURRENCY_BY_REGION: Record<string, string> = {
  AR: 'ARS',
  BO: 'BOB',
  BR: 'BRL',
  CL: 'CLP',
  CO: 'COP',
  CR: 'CRC',
  DO: 'DOP',
  EC: 'USD',
  ES: 'EUR',
  GT: 'GTQ',
  HN: 'HNL',
  MX: 'MXN',
  NI: 'NIO',
  PA: 'USD',
  PE: 'PEN',
  PY: 'PYG',
  SV: 'USD',
  US: 'USD',
  UY: 'UYU',
}

export const CURRENCIES = [
  ...new Set(['COP', 'MXN', 'USD', ...Object.values(CURRENCY_BY_REGION)]),
]

export const defaultCurrency = (region: string | null) =>
  (region ? CURRENCY_BY_REGION[region.toUpperCase()] : undefined) ?? 'USD'

const GALLON_REGIONS = new Set([
  'CO',
  'DO',
  'EC',
  'GT',
  'HN',
  'NI',
  'PA',
  'SV',
  'US',
])

export const defaultFuelUnit = (region: string | null) =>
  region && GALLON_REGIONS.has(region.toUpperCase()) ? 'gallon' : 'liter'
