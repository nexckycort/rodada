import { haversineM } from './geo.ts'
import type { GpsSample } from './model.ts'
import { CRASH_TUNING } from './tuning.ts'

export type AccelSample = {
  readonly t: number
  readonly x: number
  readonly y: number
  readonly z: number
}

export type Impact = {
  readonly at: number
  readonly peakG: number
  readonly turnedDeg: number | null
  readonly freeFallMs: number
}

export type CrashVerdict =
  | 'pending'
  | 'crash'
  | 'weak'
  | 'slow'
  | 'kept-moving'
  | 'moved-again'
  | 'no-gps'

export const measureImpact = (
  samples: readonly AccelSample[]
): Impact | null => {
  const peak = samples.reduce<AccelSample | null>(
    (best, sample) =>
      best === null || magnitude(sample) > magnitude(best) ? sample : best,
    null
  )
  if (peak === null) return null
  const [beforeFrom, beforeTo] = CRASH_TUNING.restFrom.beforeMs
  const [afterFrom, afterTo] = CRASH_TUNING.restFrom.afterMs
  return {
    at: peak.t,
    peakG: magnitude(peak),
    turnedDeg: angleDeg(
      meanVector(samples, peak.t - beforeFrom, peak.t - beforeTo),
      meanVector(samples, peak.t + afterFrom, peak.t + afterTo)
    ),
    freeFallMs: longestFreeFall(
      samples.filter(
        (sample) =>
          sample.t < peak.t &&
          sample.t >= peak.t - CRASH_TUNING.freeFallWithinMs
      )
    ),
  }
}

export const judgeCrash = (
  impact: Impact,
  track: readonly GpsSample[],
  now: number
): CrashVerdict => {
  if (!isStrong(impact)) return 'weak'
  const before = track.filter(
    (sample) =>
      sample.t <= impact.at &&
      sample.t >= impact.at - CRASH_TUNING.speedBeforeMs
  )
  if (before.length === 0) return 'no-gps'
  const speedBefore = Math.max(...speedsKmh(before))
  if (speedBefore < CRASH_TUNING.minSpeedKmh) return 'slow'

  const after = track.filter((sample) => sample.t > impact.at)
  const speeds = speedsKmh(after)
  const stoppedIndex = speeds.findIndex((kmh) => kmh < CRASH_TUNING.stillKmh)
  const stopped = after[stoppedIndex]
  const mustStopBy =
    impact.at +
    CRASH_TUNING.gpsLagMs +
    (speedBefore / 3.6 / CRASH_TUNING.minSlowdownMps2) * 1000
  const last = after.at(-1)
  if (stopped === undefined || stopped.t > mustStopBy) {
    if (last !== undefined && last.t > mustStopBy) return 'kept-moving'
    return waitOrGiveUp(impact, now)
  }

  const rest = after.slice(stoppedIndex)
  const moved = rest.some(
    (sample, index) =>
      (speeds[stoppedIndex + index] ?? 0) >= CRASH_TUNING.stillKmh ||
      haversineM(stopped, sample) >
        CRASH_TUNING.stillRadiusM + (sample.accuracy ?? 0)
  )
  if (moved) return 'moved-again'
  if (
    rest.length >= CRASH_TUNING.minStillSamples &&
    (last?.t ?? 0) - stopped.t >= CRASH_TUNING.stillForMs
  )
    return 'crash'
  return waitOrGiveUp(impact, now)
}

const isStrong = (impact: Impact) =>
  impact.peakG >= CRASH_TUNING.hardPeakG ||
  (impact.peakG >= CRASH_TUNING.minPeakG &&
    (impact.turnedDeg ?? 0) >= CRASH_TUNING.minTurnDeg)

const waitOrGiveUp = (impact: Impact, now: number) =>
  now - impact.at > CRASH_TUNING.giveUpAfterMs ? 'no-gps' : 'pending'

const speedsKmh = (samples: readonly GpsSample[]) =>
  samples.map((sample, index) => {
    if (sample.speed !== null) return sample.speed * 3.6
    const other = samples[index - 1] ?? samples[index + 1]
    if (other === undefined || other.t === sample.t) return 0
    return (haversineM(other, sample) / Math.abs(sample.t - other.t)) * 3600
  })

const magnitude = (sample: AccelSample) =>
  Math.hypot(sample.x, sample.y, sample.z)

const meanVector = (
  samples: readonly AccelSample[],
  from: number,
  to: number
) => {
  const window = samples.filter((sample) => sample.t >= from && sample.t <= to)
  if (window.length === 0) return null
  const sum = window.reduce(
    (total, sample) => ({
      x: total.x + sample.x,
      y: total.y + sample.y,
      z: total.z + sample.z,
    }),
    { x: 0, y: 0, z: 0 }
  )
  return { t: from, ...sum }
}

const angleDeg = (a: AccelSample | null, b: AccelSample | null) => {
  if (a === null || b === null) return null
  const length = magnitude(a) * magnitude(b)
  if (length === 0) return null
  const cosine = (a.x * b.x + a.y * b.y + a.z * b.z) / length
  return (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI
}

const longestFreeFall = (samples: readonly AccelSample[]) =>
  samples.reduce(
    (state, sample) => {
      if (magnitude(sample) > CRASH_TUNING.freeFallG)
        return { since: null, longest: state.longest }
      const since = state.since ?? sample.t
      return { since, longest: Math.max(state.longest, sample.t - since) }
    },
    { since: null as number | null, longest: 0 }
  ).longest
