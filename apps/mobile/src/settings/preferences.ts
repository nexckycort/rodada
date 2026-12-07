import { File, Paths } from 'expo-file-system'
import { create } from 'zustand'
import { type UnitSystem, UNIT_SYSTEMS } from '../i18n/format'

const preferenceFile = (name: string) => new File(Paths.document, `${name}.txt`)

const readChoice = <T extends string>(
  name: string,
  options: readonly T[],
  fallback: T
): T => {
  const file = preferenceFile(name)
  if (!file.exists) return fallback
  const saved = file.textSync().trim()
  return options.find((option) => option === saved) ?? fallback
}

const SWITCH = ['on', 'off'] as const

export const usePreferences = create(() => ({
  units: readChoice('units', UNIT_SYSTEMS, 'metric'),
  onboarded: readChoice('onboarded', SWITCH, 'off') === 'on',
}))

export const setUnits = async (units: UnitSystem) => {
  usePreferences.setState({ units })
  await preferenceFile('units').write(units)
}

export const completeOnboarding = async () => {
  usePreferences.setState({ onboarded: true })
  await preferenceFile('onboarded').write('on')
}
