import { Option, Schema } from 'effect'
import { File, Paths } from 'expo-file-system'
import { create } from 'zustand'

export const START_MODES = ['ask', 'alone'] as const

export type StartMode = (typeof START_MODES)[number]

const AutoRideSettings = Schema.Struct({
  enabled: Schema.Boolean,
  mode: Schema.Literals(START_MODES),
  endsAlone: Schema.Boolean,
})

export type AutoRideSettings = typeof AutoRideSettings.Type

const OFF: AutoRideSettings = { enabled: false, mode: 'ask', endsAlone: false }

const decodeSettings = Schema.decodeUnknownOption(
  Schema.fromJsonString(AutoRideSettings)
)

const settingsFile = () => new File(Paths.document, 'auto-ride.txt')

const savedSettings = (): AutoRideSettings => {
  const file = settingsFile()
  if (!file.exists) return OFF
  return Option.getOrElse(decodeSettings(file.textSync()), () => OFF)
}

export const useAutoRide = create(savedSettings)

export const saveAutoRide = async (patch: Partial<AutoRideSettings>) => {
  useAutoRide.setState(patch)
  await settingsFile().write(JSON.stringify(useAutoRide.getState()))
}
