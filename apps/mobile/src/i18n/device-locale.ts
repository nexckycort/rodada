type DeviceLocale = {
  languageCode: string | null
  regionCode: string | null
  languageTag: string
}

const FALLBACK_LOCALES = { es: 'es-CO', en: 'en-US' } as const

export const localeFor = (
  language: keyof typeof FALLBACK_LOCALES,
  device?: DeviceLocale
) => {
  if (device?.languageCode !== language) return FALLBACK_LOCALES[language]
  if (device.regionCode === null) return device.languageTag
  return `${language}-${device.regionCode}`
}
