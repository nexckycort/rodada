import { en, es } from '@rodada/i18n'
import { getLocales } from 'expo-localization'
import { savedLanguage } from './language'

const device = getLocales()[0]

const FALLBACK_LOCALES = { es: 'es-CO', en: 'en-US' } as const

export const language =
  savedLanguage() ?? (device?.languageCode === 'en' ? 'en' : 'es')

export const strings = language === 'es' ? es : en

export const locale =
  device?.languageCode === language
    ? device.languageTag
    : FALLBACK_LOCALES[language]

export const region = device?.regionCode ?? null
