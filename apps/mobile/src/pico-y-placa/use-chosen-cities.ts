import {
  addDays,
  cityDay,
  isColombianMotorcyclePlate,
  type PicoYPlacaCity,
} from '@rodada/core'
import { usePicoYPlacaRules } from './rules-store'
import { usePicoYPlacaSettings } from './settings'
import { useBogotaDay } from './use-bogota-day'

export const useChosenCities = (): readonly PicoYPlacaCity[] => {
  const cities = usePicoYPlacaRules((state) => state.rules.cities)
  const chosen = new Set(usePicoYPlacaSettings((state) => state.cities))
  return cities.filter((city) => chosen.has(city.id))
}

export const useCityDays = (city: PicoYPlacaCity, plate: string | null) => {
  const today = useBogotaDay()
  const group = usePicoYPlacaSettings((state) => state.groups[city.id]) ?? null
  return {
    today: cityDay(city, { plate, group }, today),
    tomorrow: cityDay(city, { plate, group }, addDays(today, 1)),
  }
}

export const isOfInterest = (
  cities: readonly PicoYPlacaCity[],
  plate: string | null
) => cities.length > 0 || isColombianMotorcyclePlate(plate)
