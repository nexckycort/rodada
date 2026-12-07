import type { Money } from '@rodada/core'
import {
  formatAltitude,
  formatDistance,
  formatMoney,
  formatSpeed,
} from '../i18n/format'
import { locale } from '../i18n/strings'
import { usePreferences } from './preferences'

export const useFormat = () => {
  const units = usePreferences((state) => state.units)
  return {
    units,
    distance: (meters: number) => formatDistance(meters, locale, units),
    speed: (kmh: number) => formatSpeed(kmh, locale, units),
    altitude: (meters: number) => formatAltitude(meters, locale, units),
    money: (money: Money) => formatMoney(money, locale),
  }
}
