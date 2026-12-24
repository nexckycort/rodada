import { File, Paths } from 'expo-file-system'
import { create } from 'zustand'
import { type UnitSystem, UNIT_SYSTEMS } from '../i18n/format'
import type { ReminderSettings } from '../reminders/plan'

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

const DEFAULT_REMINDERS: ReminderSettings = {
  documents: true,
  services: true,
  odometer: true,
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const readReminders = (): ReminderSettings => {
  const file = preferenceFile('reminders')
  if (!file.exists) return DEFAULT_REMINDERS
  const saved: unknown = JSON.parse(file.textSync().trim())
  if (!isObject(saved)) return DEFAULT_REMINDERS
  return {
    documents: saved.documents !== false,
    services: saved.services !== false,
    odometer: saved.odometer !== false,
  }
}

export const usePreferences = create(() => ({
  units: readChoice('units', UNIT_SYSTEMS, 'metric'),
  onboarded: readChoice('onboarded', SWITCH, 'off') === 'on',
  reminders: readReminders(),
  voice: readChoice('voice', SWITCH, 'on') === 'on',
  hideEnds: readChoice('hide-ends', SWITCH, 'on') === 'on',
}))

export const setUnits = async (units: UnitSystem) => {
  usePreferences.setState({ units })
  await preferenceFile('units').write(units)
}

export const setHideEnds = async (hideEnds: boolean) => {
  usePreferences.setState({ hideEnds })
  await preferenceFile('hide-ends').write(hideEnds ? 'on' : 'off')
}

export const setVoice = async (voice: boolean) => {
  usePreferences.setState({ voice })
  await preferenceFile('voice').write(voice ? 'on' : 'off')
}

export const completeOnboarding = async () => {
  usePreferences.setState({ onboarded: true })
  await preferenceFile('onboarded').write('on')
}

export const setReminder = async (
  key: keyof ReminderSettings,
  enabled: boolean
) => {
  const reminders = { ...usePreferences.getState().reminders, [key]: enabled }
  usePreferences.setState({ reminders })
  await preferenceFile('reminders').write(JSON.stringify(reminders))
}
