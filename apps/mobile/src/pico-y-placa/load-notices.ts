import { getActiveBike } from '../storage/bikes'
import { picoYPlacaNotices } from './notices'
import { usePicoYPlacaRules } from './rules-store'
import { usePicoYPlacaSettings } from './settings'

export const loadPicoYPlacaNotices = async (now: Date) => {
  const settings = usePicoYPlacaSettings.getState()
  if (settings.cities.length === 0) return []
  const chosen = new Set(settings.cities)
  const bike = await getActiveBike()
  if (!bike) return []
  return picoYPlacaNotices(
    {
      bike,
      cities: usePicoYPlacaRules
        .getState()
        .rules.cities.filter((city) => chosen.has(city.id)),
      groups: settings.groups,
      evening: settings.evening,
      morning: settings.morning,
    },
    now
  )
}
