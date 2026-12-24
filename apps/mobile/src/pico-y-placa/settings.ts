import { File, Paths } from 'expo-file-system'
import { create } from 'zustand'
import {
  DEFAULT_SETTINGS,
  parseSettings,
  type PicoYPlacaSettings,
} from './saved-settings'

const settingsFile = () => new File(Paths.document, 'pico-y-placa.txt')

const savedSettings = () => {
  const file = settingsFile()
  return file.exists ? parseSettings(file.textSync()) : DEFAULT_SETTINGS
}

export const usePicoYPlacaSettings = create(savedSettings)

export const useCitiesChosen = () =>
  usePicoYPlacaSettings((state) => state.cities.length > 0)

export const toggleCity = (id: string) => {
  const cities = usePicoYPlacaSettings.getState().cities
  return save({
    cities: cities.includes(id)
      ? cities.filter((city) => city !== id)
      : [...cities, id],
  })
}

export const setGroup = (city: string, group: string) =>
  save({
    groups: { ...usePicoYPlacaSettings.getState().groups, [city]: group },
  })

export const setPicoYPlacaReminder = (
  when: 'evening' | 'morning',
  enabled: boolean
) => save({ [when]: enabled })

const save = async (changes: Partial<PicoYPlacaSettings>) => {
  usePicoYPlacaSettings.setState(changes)
  await settingsFile().write(JSON.stringify(usePicoYPlacaSettings.getState()))
}
