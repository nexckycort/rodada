import { describe, expect, test } from 'bun:test'
import { estimateFuel, fromLiters, toLiters } from './fuel.ts'
import type { Bike } from './model.ts'

const bike: Bike = {
  id: 'bike-1',
  name: 'NKD',
  brand: 'AKT',
  model: 'NKD 125',
  cc: 125,
  odometerKm: 12_000,
  kmPerLiter: 40,
  fuelPricePerLiter: { amount: 4200, currency: 'COP' },
  fuelUnit: 'liter',
  plate: null,
  year: null,
  tankLiters: null,
}

describe('fuel', () => {
  test('estimates liters and cost from distance', () => {
    const estimate = estimateFuel(120_000, bike)
    expect(estimate?.liters).toBeCloseTo(3, 9)
    expect(estimate?.cost).toEqual({ amount: 12_600, currency: 'COP' })
  })

  test('returns null without consumption and no cost without price', () => {
    expect(estimateFuel(10_000, { ...bike, kmPerLiter: null })).toBeNull()
    expect(
      estimateFuel(10_000, { ...bike, fuelPricePerLiter: null })?.cost
    ).toBeNull()
  })

  test('converts US gallons', () => {
    expect(toLiters(1, 'gallon')).toBe(3.785411784)
    expect(fromLiters(3.785411784, 'gallon')).toBeCloseTo(1, 12)
    expect(toLiters(5, 'liter')).toBe(5)
    expect(fromLiters(toLiters(2.5, 'gallon'), 'gallon')).toBeCloseTo(2.5, 12)
  })
})
