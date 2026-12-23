import { File, Paths } from 'expo-file-system'
import { create } from 'zustand'
import { type UnitSystem, UNIT_SYSTEMS } from '../i18n/format'
import type { PicoYPlacaCity } from '../vehicle/pico-y-placa'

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

export type ReminderKey =
  | 'soat'
  | 'inspection'
  | 'vehicleTax'
  | 'oil'
  | 'generalInspection'
  | 'tires'
  | 'battery'

const REMINDER_KEYS: readonly ReminderKey[] = [
  'soat',
  'inspection',
  'vehicleTax',
  'oil',
  'generalInspection',
  'tires',
  'battery',
]

const DEFAULT_REMINDERS: Record<ReminderKey, boolean> = {
  soat: true,
  inspection: true,
  vehicleTax: true,
  oil: true,
  generalInspection: true,
  tires: false,
  battery: true,
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const readReminders = (): Record<ReminderKey, boolean> => {
  const file = preferenceFile('reminders')
  if (!file.exists) return { ...DEFAULT_REMINDERS }
  const saved: unknown = JSON.parse(file.textSync().trim())
  if (!isObject(saved)) return { ...DEFAULT_REMINDERS }
  return REMINDER_KEYS.reduce(
    (all, key) => {
      all[key] =
        typeof saved[key] === 'boolean' ? saved[key] : DEFAULT_REMINDERS[key]
      return all
    },
    { ...DEFAULT_REMINDERS }
  )
}

export type PicoYPlaca = {
  readonly city: PicoYPlacaCity
  readonly digit: number
}

const isPicoYPlaca = (value: unknown): value is PicoYPlaca =>
  isObject(value) &&
  typeof value.city === 'string' &&
  typeof value.digit === 'number'

const readPicoYPlaca = (): Record<string, PicoYPlaca> => {
  const file = preferenceFile('pico-y-placa')
  if (!file.exists) return {}
  const saved: unknown = JSON.parse(file.textSync().trim())
  if (!isObject(saved)) return {}
  return Object.fromEntries(
    Object.entries(saved).filter((entry): entry is [string, PicoYPlaca] =>
      isPicoYPlaca(entry[1])
    )
  )
}

export const usePreferences = create(() => ({
  units: readChoice('units', UNIT_SYSTEMS, 'metric'),
  onboarded: readChoice('onboarded', SWITCH, 'off') === 'on',
  reminders: readReminders(),
  autoRecord: readChoice('auto-record', SWITCH, 'off') === 'on',
  picoYPlaca: readPicoYPlaca(),
}))

export const setUnits = async (units: UnitSystem) => {
  usePreferences.setState({ units })
  await preferenceFile('units').write(units)
}

export const completeOnboarding = async () => {
  usePreferences.setState({ onboarded: true })
  await preferenceFile('onboarded').write('on')
}

export const setReminder = async (key: ReminderKey, enabled: boolean) => {
  const reminders = { ...usePreferences.getState().reminders, [key]: enabled }
  usePreferences.setState({ reminders })
  await preferenceFile('reminders').write(JSON.stringify(reminders))
}

export const setAutoRecord = async (enabled: boolean) => {
  usePreferences.setState({ autoRecord: enabled })
  await preferenceFile('auto-record').write(enabled ? 'on' : 'off')
}

export const setPicoYPlaca = async (
  bikeId: string,
  value: PicoYPlaca | null
) => {
  const current = usePreferences.getState().picoYPlaca
  const picoYPlaca = { ...current }
  if (value === null) delete picoYPlaca[bikeId]
  else picoYPlaca[bikeId] = value
  usePreferences.setState({ picoYPlaca })
  await preferenceFile('pico-y-placa').write(JSON.stringify(picoYPlaca))
}
