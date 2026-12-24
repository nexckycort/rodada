import { describe, expect, test } from 'bun:test'
import { BikeInput, RideInput } from '@rodada/contracts'
import { analyzeRide, decodeSamples, type GpsSample } from '@rodada/core'
import { Schema } from 'effect'
import type { RideDetail } from '../storage/rides'
import { bikeInput, rideInput } from './payload'

const at = (index: number) => 1_700_000_000_000 + index * 1000

const samples: GpsSample[] = Array.from({ length: 120 }, (_, i) => ({
  t: at(i),
  lat: 4.6 + i * 0.0001,
  lon: -74.08,
  alt: 2600 + i * 0.5,
  accuracy: 5,
  speed: 11,
  heading: 0,
}))

const stops: RideDetail['stops'] = [
  {
    id: '0193a1f0-0000-7000-8000-000000000002',
    startedAt: at(50),
    endedAt: at(60),
    durationS: 10,
    lat: 4.605,
    lon: -74.08,
    kind: 'fuel',
    placeName: 'Terpel',
    note: null,
    expense: null,
    fuel: { liters: 5, total: { amount: 80_000, currency: 'COP' } },
    photos: [
      {
        id: '0193a1f0-0000-7000-8000-000000000003',
        uri: 'file:///p.jpg',
        remoteUrl: null,
      },
    ],
  },
]

const ride = (overrides: Partial<RideDetail> = {}): RideDetail => ({
  id: '0193a1f0-0000-7000-8000-000000000001',
  title: null,
  bikeId: null,
  startedAt: at(0),
  endedAt: at(119),
  status: 'finished',
  crop: { from: at(10), to: at(100) + 0.4 },
  samples,
  pauses: [{ from: at(50), to: at(60) }],
  analysis: analyzeRide(samples, {}),
  stops,
  allStops: stops,
  updatedAt: at(200),
  ...overrides,
})

describe('rideInput', () => {
  test('builds a payload the contract accepts', () => {
    const payload = rideInput(ride(), 'Rodada')
    expect(() => Schema.encodeUnknownSync(RideInput)(payload)).not.toThrow()
    expect(payload.crop).toEqual({ from: at(10), to: at(100) })
    expect(payload.stops[0]).not.toHaveProperty('photos')
  })

  test('carries when it was last edited on the phone', () => {
    expect(rideInput(ride(), 'Rodada').editedAt).toBe(at(200))
  })

  test('sends stops hidden by the crop so another phone can restore them', () => {
    expect(rideInput(ride({ stops: [] }), 'Rodada').stops).toHaveLength(1)
  })

  test('sends the full track, decodable on the other side', () => {
    expect(decodeSamples(rideInput(ride(), 'Rodada').track)).toHaveLength(
      samples.length
    )
  })

  test('uses the fallback title for untitled rides and caps its length', () => {
    expect(rideInput(ride(), 'Rodada · lun').title).toBe('Rodada · lun')
    expect(
      rideInput(ride({ title: 'x'.repeat(200) }), 'Rodada').title
    ).toHaveLength(120)
  })

  test('closes a ride without an end at its last sample', () => {
    expect(rideInput(ride({ endedAt: null }), 'Rodada').endedAt).toBe(at(119))
  })
})

describe('bikeInput', () => {
  test('builds a payload the contract accepts', () => {
    const payload = bikeInput({
      id: '0193a1f0-0000-7000-8000-000000000004',
      name: 'La negra',
      brand: 'Yamaha',
      model: 'FZ',
      cc: 149.6,
      odometerKm: 12_000,
      kmPerLiter: 38,
      fuelPricePerLiter: { amount: 4200, currency: 'COP' },
      fuelUnit: 'gallon',
      plate: null,
      year: null,
      tankLiters: null,
    })
    expect(payload.cc).toBe(150)
    expect(() => Schema.encodeUnknownSync(BikeInput)(payload)).not.toThrow()
  })
})
