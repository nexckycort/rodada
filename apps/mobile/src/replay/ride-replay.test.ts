import { describe, expect, test } from 'bun:test'
import { type GpsSample, haversineM } from '@rodada/core'
import { HIDDEN_RADIUS_M } from '../share/shareable'
import { rideReplay } from './ride-replay'

const T0 = 1_700_000_000_000

const samples: GpsSample[] = Array.from({ length: 900 }, (_, index) => ({
  t: T0 + index * 1000,
  lat: 4.6 + index * 0.0001,
  lon: -74.08,
  alt: 2600,
  accuracy: 5,
  speed: 11,
  heading: 0,
}))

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

const ride = {
  samples,
  crop: null,
  pauses: [],
  stops: [stopAt('home', 3), stopAt('café', 450), stopAt('garage', 890)],
}

const start = { lat: 4.6, lon: -74.08 }
const end = { lat: 4.6899, lon: -74.08 }

describe('rideReplay', () => {
  test('keeps the hidden ends out of the route, the camera and the stops', () => {
    const { replay, stops } = rideReplay(ride, true)
    if (!replay) throw new Error('expected a replay')
    const places = [
      ...replay.path,
      ...replay.frames.map((frame) => frame.point),
    ]
    places.forEach((place) => {
      expect(haversineM(place, start)).toBeGreaterThan(HIDDEN_RADIUS_M)
      expect(haversineM(place, end)).toBeGreaterThan(HIDDEN_RADIUS_M)
    })
    expect(stops.map((stop) => stop.id)).toEqual(['café'])
    expect(replay.stops.map((stop) => stop.id)).toEqual(['café'])
  })

  test('shows everything when the rider asks for it', () => {
    const { replay, stops } = rideReplay(ride, false)
    expect(stops).toHaveLength(3)
    expect(haversineM(replay?.path[0] ?? end, start)).toBeLessThan(5)
  })

  test('has no replay when hiding the ends leaves nothing', () => {
    const short = { ...ride, samples: samples.slice(0, 40) }
    expect(rideReplay(short, true).replay).toBeNull()
    expect(rideReplay(short, false).replay).not.toBeNull()
  })
})
