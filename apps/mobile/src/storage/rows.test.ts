import { describe, expect, test } from 'bun:test'
import {
  bikeFromRow,
  bikeParams,
  garageFromRow,
  previewFromJson,
  type StopRow,
  statsFromJson,
  stopFromRow,
  stopPatchColumns,
} from './rows'

const stopRow: StopRow = {
  id: 'stop-1',
  ride_id: 'ride-1',
  started_at: 1_000,
  ended_at: 181_000,
  lat: 4.6,
  lon: -74.08,
  kind: 'fuel',
  place_name: 'OXXO',
  note: null,
  expense_amount: null,
  expense_currency: null,
  fuel_liters: 5,
  fuel_total_amount: 80_000,
  fuel_total_currency: 'COP',
  updated_at: 0,
}

describe('stopFromRow', () => {
  test('maps fuel, money and duration', () => {
    const stop = stopFromRow(stopRow, [])
    expect(stop.durationS).toBe(180)
    expect(stop.kind).toBe('fuel')
    expect(stop.fuel).toEqual({
      liters: 5,
      total: { amount: 80_000, currency: 'COP' },
    })
    expect(stop.expense).toBeNull()
  })

  test('drops unknown kinds instead of trusting the column', () => {
    expect(stopFromRow({ ...stopRow, kind: 'teleport' }, []).kind).toBeNull()
  })
})

describe('stopPatchColumns', () => {
  test('only touches the fields present in the patch', () => {
    expect(stopPatchColumns({ note: 'café' })).toEqual({ note: 'café' })
  })

  test('clearing fuel nulls every fuel column', () => {
    expect(stopPatchColumns({ fuel: null })).toEqual({
      fuel_liters: null,
      fuel_total_amount: null,
      fuel_total_currency: null,
    })
  })

  test('expense splits into amount and currency', () => {
    expect(
      stopPatchColumns({ expense: { amount: 12_000, currency: 'COP' } })
    ).toEqual({ expense_amount: 12_000, expense_currency: 'COP' })
  })
})

describe('bike rows', () => {
  test('round-trips through params and row', () => {
    const bike = {
      id: 'bike-1',
      name: 'NKD',
      brand: 'AKT',
      model: 'NKD 125',
      cc: 125,
      odometerKm: 12_345.6,
      kmPerLiter: 40,
      fuelPricePerLiter: { amount: 4_200, currency: 'COP' },
      fuelUnit: 'gallon' as const,
      plate: null,
      year: null,
      tankLiters: null,
    }
    expect(
      bikeFromRow({
        id: bike.id,
        name: bike.name,
        brand: bike.brand,
        model: bike.model,
        cc: bike.cc,
        odometer_km: bike.odometerKm,
        km_per_liter: bike.kmPerLiter,
        fuel_price_amount: 4_200,
        fuel_price_currency: 'COP',
        fuel_unit: 'gallon',
        plate: null,
        year: null,
        tank_liters: null,
        active: 1,
        updated_at: 0,
        synced_at: null,
        deleted_at: null,
      })
    ).toEqual(bike)
    expect(bikeParams(bike).slice(7, 10)).toEqual([4_200, 'COP', 'gallon'])
  })
})

describe('json columns', () => {
  test('invalid stats decode to null instead of crashing', () => {
    expect(statsFromJson('{"distanceM":"far"}')).toBeNull()
    expect(statsFromJson(null)).toBeNull()
  })

  test('preview decodes points', () => {
    expect(previewFromJson('[{"lat":1,"lon":2}]')).toEqual([{ lat: 1, lon: 2 }])
    expect(previewFromJson('nope')).toEqual([])
  })
})

describe('garageFromRow', () => {
  const row = {
    id: 'entry-1',
    bike_id: 'bike-1',
    data_json: JSON.stringify({
      type: 'document',
      kind: 'soat',
      name: null,
      number: null,
      issuer: null,
      expiresOn: '2027-03-04',
      cost: null,
      note: null,
    }),
    updated_at: 2_000,
    synced_at: null,
    deleted_at: null,
  }

  test('decodes the entry kept as json', () => {
    const entry = garageFromRow(row)
    expect(entry?.editedAt).toBe(2_000)
    expect(entry?.data).toMatchObject({ type: 'document', kind: 'soat' })
  })

  test('skips an entry written by a newer app', () => {
    expect(
      garageFromRow({ ...row, data_json: '{"type":"trailer"}' })
    ).toBeNull()
  })
})
