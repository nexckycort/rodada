import { describe, expect, test } from 'bun:test'
import type { Bike } from '@rodada/core'
import { bikeFields, bikeFromFields } from './bike-fields'

const bike: Bike = {
  id: 'bike-1',
  name: 'La Negra',
  brand: 'Yamaha',
  model: 'FZ 25',
  cc: 249,
  odometerKm: 18_420,
  kmPerLiter: 35,
  fuelPricePerLiter: { amount: 4200, currency: 'COP' },
  fuelUnit: 'gallon',
  plate: 'ABC12D',
  year: 2022,
  tankLiters: 14,
}

describe('bikeFields', () => {
  test('shows gallons and saves liters again', () => {
    const saved = bikeFromFields('bike-1', bikeFields(bike, 'CO'))
    expect(bikeFields(bike, 'CO').tank).toBe('3.7')
    expect(saved.tankLiters).toBeCloseTo(14, 1)
    expect(saved.kmPerLiter).toBeCloseTo(35, 1)
    expect(saved.fuelPricePerLiter?.amount).toBeCloseTo(4200, 0)
    expect(saved).toMatchObject({ name: 'La Negra', year: 2022, cc: 249 })
  })

  test('shows whole kilometers after rides added fractions', () => {
    const ridden = { ...bike, odometerKm: 12_401.986791413437 }
    expect(bikeFields(ridden, 'CO').odometer).toBe('12402')
    expect(bikeFromFields('bike-1', bikeFields(ridden, 'CO')).odometerKm).toBe(
      12_402
    )
  })

  test('cleans the plate and drops an impossible year', () => {
    const saved = bikeFromFields('bike-1', {
      ...bikeFields(bike, 'CO'),
      plate: 'abc-12d',
      year: '22',
      brand: ' ',
    })
    expect(saved).toMatchObject({ plate: 'ABC12D', year: null, brand: null })
  })
})
