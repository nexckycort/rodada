import { en, es } from '@rodada/i18n'
import { getLocales } from 'expo-localization'
import { localeFor } from './device-locale'
import { savedLanguage } from './language'

const device = getLocales()[0]

export const language =
  savedLanguage() ?? (device?.languageCode === 'en' ? 'en' : 'es')

export const strings = language === 'es' ? es : en

export const locale = localeFor(language, device)

export const region = device?.regionCode ?? null
