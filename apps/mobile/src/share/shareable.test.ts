import { describe, expect, test } from 'bun:test'
import { analyzeRide, type GpsSample, haversineM } from '@rodada/core'
import type { RideDetail } from '../storage/rides'
import { HIDDEN_RADIUS_M, shareable } from './shareable'

const T0 = 1_700_000_000_000

const samples: GpsSample[] = Array.from({ length: 600 }, (_, index) => ({
  t: T0 + index * 1000,
  lat: 4.6 + index * 0.0001,
  lon: -74.08,
  alt: null,
  accuracy: 5,
  speed: 11,
  heading: 0,
}))

const home = { lat: 4.6, lon: -74.08 }
const end = { lat: 4.6599, lon: -74.08 }

const stopAt = (id: string, index: number) => ({
  id,
  startedAt: T0 + index * 1000,
  endedAt: T0 + (index + 5) * 1000,
  durationS: 5,
  lat: 4.6 + index * 0.0001,
  lon: -74.08,
  kind: null,
  placeName: null,
  note: null,
  expense: null,
  fuel: null,
  photos: [],
})

const ride: RideDetail = {
  id: 'ride-1',
  title: null,
  bikeId: null,
  startedAt: T0,
  endedAt: T0 + 599_000,
  status: 'finished',
  crop: null,
  samples,
  pauses: [],
  analysis: analyzeRide(samples),
  stops: [stopAt('home', 3), stopAt('café', 300)],
  allStops: [],
  updatedAt: T0,
}

describe('shareable', () => {
  test('never draws where the ride starts or ends', () => {
    const shown = shareable(ride, true)
    const points = shown.analysis.segments.flatMap((segment) => segment.points)
    expect(points.length).toBeGreaterThan(0)
    points.forEach((point) => {
      expect(haversineM(point, home)).toBeGreaterThan(HIDDEN_RADIUS_M)
      expect(haversineM(point, end)).toBeGreaterThan(HIDDEN_RADIUS_M)
    })
    expect(shown.stops.map((stop) => stop.id)).toEqual(['café'])
    expect(shown.analysis.stats).toBe(ride.analysis.stats)
  })

  test('leaves out what the rider cropped even when ends are shown', () => {
    const crop = { from: T0 + 100_000, to: T0 + 200_000 }
    expect(shareable({ ...ride, crop }, false).samples).toHaveLength(101)
  })
})
