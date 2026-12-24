import { formatDistance, formatNumber, type UnitSystem } from '../i18n/format'

const FT_PER_M = 3.28084

const FT_PER_MI = 5280

export const roadDistance = (
  meters: number,
  locale: string,
  units: UnitSystem
) => {
  const value = units === 'imperial' ? meters * FT_PER_M : meters
  const rounded = value < 100 ? roundTo(value, 10) : roundTo(value, 50)
  if (rounded >= (units === 'imperial' ? FT_PER_MI / 5 : 1000))
    return formatDistance(meters, locale, units)
  return `${formatNumber(rounded, locale)} ${units === 'imperial' ? 'ft' : 'm'}`
}

const roundTo = (value: number, step: number) => Math.round(value / step) * step
