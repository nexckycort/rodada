import { Option, Schema } from 'effect'
import { File, Paths } from 'expo-file-system'
import { create } from 'zustand'

const CrashSettings = Schema.Struct({
  enabled: Schema.Boolean,
  keepsEvents: Schema.Boolean,
})

type CrashSettings = typeof CrashSettings.Type

const OFF: CrashSettings = { enabled: false, keepsEvents: false }

const decodeSettings = Schema.decodeUnknownOption(
  Schema.fromJsonString(CrashSettings)
)

const settingsFile = () => new File(Paths.document, 'crash-detection.txt')

const savedSettings = () => {
  const file = settingsFile()
  if (!file.exists) return OFF
  return Option.getOrElse(decodeSettings(file.textSync()), () => OFF)
}

export const useCrashSettings = create(savedSettings)

export const saveCrashSettings = async (patch: Partial<CrashSettings>) => {
  useCrashSettings.setState(patch)
  await settingsFile().write(JSON.stringify(useCrashSettings.getState()))
}
