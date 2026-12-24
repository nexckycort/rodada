import { locale } from '../i18n/strings'
import { usePreferences } from '../settings/preferences'
import { roadDistance } from './distance-text'

export const useRoadDistance = () => {
  const units = usePreferences((state) => state.units)
  return (meters: number) => roadDistance(meters, locale, units)
}
