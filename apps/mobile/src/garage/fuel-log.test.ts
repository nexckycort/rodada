import { describe, expect, test } from 'bun:test'
import { fuelLog } from './fuel-log'

const fill = (
  day: number,
  odometerKm: number | null,
  liters: number,
  fullTank = true,
  missedPrevious = false
) => ({
  id: String(day),
  bikeId: 'bike',
  editedAt: day,
  data: {
    type: 'fuel' as const,
    filledAt: day,
    odometerKm,
    liters,
    total: { amount: liters * 4000, currency: 'COP' },
    fullTank,
    missedPrevious,
    station: null,
  },
})

describe('fuelLog', () => {
  test('measures from full tank to full tank', () => {
    const log = fuelLog([fill(1, 1000, 8), fill(2, 1300, 10)])
    expect(log.kmPerLiter).toBe(30)
    expect(log.costPerKm?.amount).toBeCloseTo(133.33, 1)
    expect(log.steps.map((step) => step.kmPerLiter)).toEqual([30, null])
  })

  test('adds partial fills to the tank that closes them', () => {
    const log = fuelLog([
      fill(1, 1000, 8),
      fill(2, 1100, 4, false),
      fill(3, 1300, 6),
    ])
    expect(log.kmPerLiter).toBe(30)
  })

  test('skips the tank when a fill-up was not recorded', () => {
    const log = fuelLog([
      fill(1, 1000, 8),
      fill(2, 1600, 10, true, true),
      fill(3, 1900, 10),
    ])
    expect(log.kmPerLiter).toBe(30)
  })

  test('ignores fills without odometer or with one that goes back', () => {
    expect(fuelLog([fill(1, 1000, 8), fill(2, null, 5)]).kmPerLiter).toBeNull()
    expect(fuelLog([fill(1, 1000, 8), fill(2, 900, 5)]).kmPerLiter).toBeNull()
  })
})
