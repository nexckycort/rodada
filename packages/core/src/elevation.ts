import { median } from './geo.ts'
import type { ElevationPoint } from './model.ts'
import { RIDE_TUNING } from './tuning.ts'

export const analyzeElevation = (
  samples: readonly { readonly alt: number | null }[],
  distances: readonly number[]
) => {
  const raw = samples.flatMap((sample, index) =>
    sample.alt === null || !Number.isFinite(sample.alt)
      ? []
      : [{ altM: sample.alt, distanceM: distances[index] ?? 0 }]
  )
  const medians = slide(
    raw.map((point) => point.altM),
    RIDE_TUNING.altMedianWindow,
    median
  )
  const smoothed = slide(medians, RIDE_TUNING.altMeanWindow, mean)
  const climb = { gain: 0, loss: 0, reference: smoothed[0] ?? 0 }
  for (const altM of smoothed) {
    if (Math.abs(altM - climb.reference) < RIDE_TUNING.altHysteresisM) continue
    if (altM > climb.reference) climb.gain += altM - climb.reference
    if (altM < climb.reference) climb.loss += climb.reference - altM
    climb.reference = altM
  }
  const step = Math.max(
    1,
    (smoothed.length - 1) / (RIDE_TUNING.elevationMaxPoints - 1)
  )
  const picks =
    smoothed.length === 0
      ? []
      : Array.from(
          { length: Math.min(smoothed.length, RIDE_TUNING.elevationMaxPoints) },
          (_, index) => Math.min(smoothed.length - 1, Math.round(index * step))
        )
  return {
    gainM: climb.gain,
    lossM: climb.loss,
    minAltM: smoothed.length === 0 ? null : Math.min(...smoothed),
    maxAltM: smoothed.length === 0 ? null : Math.max(...smoothed),
    profile: picks.map((index): ElevationPoint => ({
      distanceM: raw[index]?.distanceM ?? 0,
      altM: smoothed[index] ?? 0,
    })),
  }
}

const slide = (
  values: readonly number[],
  size: number,
  reduce: (window: readonly number[]) => number
) => {
  const half = Math.floor(size / 2)
  return values.map((_, index) =>
    reduce(values.slice(Math.max(0, index - half), index + half + 1))
  )
}

const mean = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length)
