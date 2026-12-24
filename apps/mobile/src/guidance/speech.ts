import * as Speech from 'expo-speech'
import { Platform } from 'react-native'
import { carNative } from '../car/native'
import { language } from '../i18n/strings'
import { usePreferences } from '../settings/preferences'

const IOS_VOICES = { es: 'es-MX', en: 'en-US' } as const

export const say = (text: string) => {
  if (!usePreferences.getState().voice || carNative?.say(text)) return
  Speech.speak(text, {
    language: Platform.OS === 'ios' ? IOS_VOICES[language] : language,
    useApplicationAudioSession: false,
  })
}

export const interrupt = (text: string) => {
  hush()
  say(text)
}

export const hush = () => {
  carNative?.hush()
  void Speech.stop().catch(() => undefined)
}
