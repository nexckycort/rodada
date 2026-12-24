import { distanceValue, type UnitSystem } from '../i18n/format'

const FT_PER_M = 3.28084

export type CarDistance = {
  readonly value: number
  readonly unit: 'm' | 'km' | 'ft' | 'mi'
}

export const carDistance = (meters: number, units: UnitSystem): CarDistance => {
  const short = units === 'imperial' ? meters * FT_PER_M : meters
  const step = short < 100 ? 10 : 50
  const value = Math.round(short / step) * step
  if (value < 1000) return { value, unit: units === 'imperial' ? 'ft' : 'm' }
  return {
    value: Math.round(distanceValue(meters, units) * 10) / 10,
    unit: units === 'imperial' ? 'mi' : 'km',
  }
}
