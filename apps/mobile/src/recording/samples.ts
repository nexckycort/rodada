import type { GpsSample } from '@rodada/core'
import type { LocationObject } from 'expo-location'

export const toSample = (location: LocationObject): GpsSample => ({
  t: Math.round(location.timestamp),
  lat: location.coords.latitude,
  lon: location.coords.longitude,
  alt: location.coords.altitude,
  accuracy: nonNegative(location.coords.accuracy),
  speed: nonNegative(location.coords.speed),
  heading: nonNegative(location.coords.heading),
})

const nonNegative = (value: number | null) =>
  value === null || value < 0 || !Number.isFinite(value) ? null : value

export const isUsable = (sample: GpsSample) =>
  Number.isFinite(sample.lat) &&
  Number.isFinite(sample.lon) &&
  Math.abs(sample.lat) <= 90 &&
  Math.abs(sample.lon) <= 180 &&
  !(sample.lat === 0 && sample.lon === 0)

export const toSamples = (locations: readonly LocationObject[]) =>
  locations
    .map(toSample)
    .filter(isUsable)
    .sort((a, b) => a.t - b.t)
