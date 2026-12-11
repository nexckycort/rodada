import { describe, expect, test } from 'bun:test'
import { vehicleHealth } from './vehicle-health'

const today = new Date('2026-12-11T15:30:00')
const dates = (soat: string | null, inspection: string | null) => ({
  soatExpiresOn: soat,
  inspectionExpiresOn: inspection,
})

describe('vehicleHealth', () => {
  test('is ok when everything is valid far from expiry and no fines', () => {
    expect(
      vehicleHealth(
        dates('2027-09-05', '2027-09-05'),
        { overdueCount: 0 },
        today
      )
    ).toBe('ok')
  })
  test('is expired when a document is overdue', () => {
    expect(
      vehicleHealth(
        dates('2026-12-01', '2027-09-05'),
        { overdueCount: 0 },
        today
      )
    ).toBe('expired')
  })
  test('is expired with overdue fines even with valid documents', () => {
    expect(
      vehicleHealth(
        dates('2027-09-05', '2027-09-05'),
        { overdueCount: 2 },
        today
      )
    ).toBe('expired')
  })
  test('is warning with missing dates', () => {
    expect(
      vehicleHealth(dates(null, '2027-09-05'), { overdueCount: 0 }, today)
    ).toBe('warning')
  })
  test('is warning when a document expires soon', () => {
    expect(
      vehicleHealth(
        dates('2027-01-05', '2027-09-05'),
        { overdueCount: 0 },
        today
      )
    ).toBe('warning')
  })
  test('is warning with no fines check yet', () => {
    expect(vehicleHealth(dates('2027-09-05', '2027-09-05'), null, today)).toBe(
      'warning'
    )
  })
})
