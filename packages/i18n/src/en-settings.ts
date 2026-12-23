import type { esSettings } from './es-settings.ts'

export const enSettings: typeof esSettings = {
  title: 'Settings',
  general: 'General',
  recording: 'Recording',
  about: 'About',
  language: 'Language',
  languageRestart: 'The language changes the next time you open the app.',
  languages: { es: 'Español', en: 'English' },
  theme: 'Theme',
  themes: { system: 'System', light: 'Light', dark: 'Dark' },
  units: 'Units',
  unitSystems: { metric: 'Kilometers', imperial: 'Miles' },
  keepAwake: 'Keep the screen on while recording',
  autoRecord: 'Auto-record on movement',
  battery: 'Battery',
  version: 'Version',
  privacy: 'Privacy policy',
  privacyUrl: 'https://rodada.evuo.cc/privacy',
}
