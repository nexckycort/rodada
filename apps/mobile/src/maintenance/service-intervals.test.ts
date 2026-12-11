import { describe, expect, test } from 'bun:test'
import { forecastServices } from './service-intervals'

const at = (iso: string) => Date.parse(iso)

const oil = (iso: string, km: number) => ({
  kind: 'oil',
  performedAt: at(iso),
  odometerKm: km,
})

describe('forecastServices', () => {
  test('projects the next oil change in km with its progress', () => {
    const forecast = forecastServices(
      [oil('2026-10-10T10:00:00', 11_200)],
      12_400
    )
    const oilChange = forecast.find((service) => service.kind === 'oil')
    expect(oilChange?.dueInKm).toBe(1_800)
    expect(oilChange?.progress).toBeCloseTo(1 - 1800 / 3000)
  })

  test('shows a km service as due when past its interval', () => {
    const forecast = forecastServices(
      [oil('2026-06-10T10:00:00', 6_000)],
      12_400
    )
    const oilChange = forecast.find((service) => service.kind === 'oil')
    expect(oilChange?.dueInKm).toBeLessThanOrEqual(0)
    expect(oilChange?.progress).toBe(1)
  })

  test('projects month-based services from the last record', () => {
    const forecast = forecastServices(
      [
        {
          kind: 'general-inspection',
          performedAt: at('2026-06-15T10:00:00'),
          odometerKm: 9_800,
        },
      ],
      12_400
    )
    const inspection = forecast.find(
      (service) => service.kind === 'general-inspection'
    )
    expect(inspection?.dueOn?.getMonth()).toBe(11)
    expect(inspection?.dueInKm).toBeNull()
  })

  test('skips services with no records', () => {
    const forecast = forecastServices([], 12_400)
    expect(forecast).toEqual([])
  })
})
