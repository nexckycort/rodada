import { expect, test } from 'bun:test'
import type { LocationObject } from 'expo-location'
import { toSamples } from './samples'

const location = (
  timestamp: number,
  coords: Partial<LocationObject['coords']> = {}
): LocationObject => ({
  timestamp,
  coords: {
    latitude: 4.6,
    longitude: -74.08,
    altitude: 2600,
    accuracy: 5,
    altitudeAccuracy: 3,
    heading: 90,
    speed: 10,
    ...coords,
  },
})

test('sorts by time and maps iOS negative values to null', () => {
  const samples = toSamples([
    location(2000, { speed: -1, heading: -1 }),
    location(1000),
  ])
  expect(samples.map((sample) => sample.t)).toEqual([1000, 2000])
  expect(samples[1]?.speed).toBeNull()
  expect(samples[1]?.heading).toBeNull()
})

test('drops null island and out of range coordinates', () => {
  expect(
    toSamples([
      location(1, { latitude: 0, longitude: 0 }),
      location(2, { latitude: 91 }),
    ])
  ).toEqual([])
})
