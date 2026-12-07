import { haversineM, median } from './geo.ts'
import type { GpsSample } from './model.ts'
import { RIDE_TUNING } from './tuning.ts'

export type Motion = {
  readonly recent: readonly GpsSample[]
  readonly speeds: readonly number[]
  readonly rejected: number
}

export type AcceptedSample = {
  readonly sample: GpsSample
  readonly previous: GpsSample | null
  readonly rawMps: number
  readonly smoothedMps: number
}

export const initialMotion: Motion = { recent: [], speeds: [], rejected: 0 }

export const advanceMotion = (
  motion: Motion,
  sample: GpsSample
): { readonly motion: Motion; readonly accepted: AcceptedSample | null } => {
  const previous = motion.recent[motion.recent.length - 1] ?? null
  if (!isUsable(sample) || (previous !== null && sample.t <= previous.t)) {
    return { motion, accepted: null }
  }
  const jumped =
    previous !== null && impliedMps(previous, sample) > RIDE_TUNING.maxSpeedMps
  if (jumped && motion.rejected < RIDE_TUNING.maxConsecutiveRejects) {
    return {
      motion: { ...motion, rejected: motion.rejected + 1 },
      accepted: null,
    }
  }
  const recent = jumped
    ? [sample]
    : [...motion.recent, sample].slice(-RIDE_TUNING.speedBaselineSamples)
  const rawMps = jumped
    ? (deviceSpeed(sample) ?? 0)
    : (deviceSpeed(sample) ?? derivedSpeed(recent, sample))
  const speeds = [...(jumped ? [] : motion.speeds), rawMps].slice(
    -RIDE_TUNING.speedMedianWindow
  )
  return {
    motion: { recent, speeds, rejected: 0 },
    accepted: {
      sample,
      previous: jumped ? null : previous,
      rawMps,
      smoothedMps: median(speeds),
    },
  }
}

export const impliedMps = (a: GpsSample, b: GpsSample) =>
  haversineM(a, b) / Math.max((b.t - a.t) / 1000, 0.001)

const isUsable = (sample: GpsSample) =>
  Number.isFinite(sample.lat) &&
  Number.isFinite(sample.lon) &&
  Number.isFinite(sample.t) &&
  Math.abs(sample.lat) <= 90 &&
  Math.abs(sample.lon) <= 180 &&
  (sample.accuracy === null || sample.accuracy <= RIDE_TUNING.maxAccuracyM)

const deviceSpeed = (sample: GpsSample) =>
  sample.speed !== null &&
  Number.isFinite(sample.speed) &&
  sample.speed >= 0 &&
  sample.speed <= RIDE_TUNING.maxSpeedMps
    ? sample.speed
    : null

const derivedSpeed = (recent: readonly GpsSample[], sample: GpsSample) => {
  const baseline =
    recent.find(
      (candidate) =>
        candidate !== sample &&
        sample.t - candidate.t <= RIDE_TUNING.speedBaselineS * 1000
    ) ?? recent[recent.length - 2]
  if (baseline === undefined) return 0
  return impliedMps(baseline, sample)
}

export type PauseCore = {
  readonly phase: 'moving' | 'autoPaused'
  readonly slowSince: number | null
  readonly anchor: GpsSample | null
  readonly center: {
    readonly lat: number
    readonly lon: number
    readonly n: number
  }
  readonly fastSince: number | null
  readonly lastSlowAt: number | null
  readonly lastFastAt: number | null
}

export const initialPauseCore: PauseCore = {
  phase: 'moving',
  slowSince: null,
  anchor: null,
  center: { lat: 0, lon: 0, n: 0 },
  fastSince: null,
  lastSlowAt: null,
  lastFastAt: null,
}

const STOP_MPS = RIDE_TUNING.stopSpeedKmh / 3.6
const RESUME_MPS = RIDE_TUNING.resumeSpeedKmh / 3.6

export const advancePause = (
  core: PauseCore,
  accepted: AcceptedSample
): {
  readonly core: PauseCore
  readonly changed: boolean
  readonly since: number
} => {
  const sample = accepted.sample
  if (core.phase === 'moving')
    return advanceMoving(core, sample, accepted.smoothedMps)
  const n = core.center.n + 1
  const center = {
    lat: core.center.lat + (sample.lat - core.center.lat) / n,
    lon: core.center.lon + (sample.lon - core.center.lon) / n,
    n,
  }
  const distance = haversineM(
    core.center.n === 0 ? sample : core.center,
    sample
  )
  const fastSince =
    accepted.smoothedMps > RESUME_MPS &&
    distance > RIDE_TUNING.resumeMinDistanceM
      ? (core.fastSince ?? sample.t)
      : null
  const resumes =
    distance > RIDE_TUNING.resumeRadiusM ||
    (fastSince !== null &&
      sample.t - fastSince >= RIDE_TUNING.resumeAfterS * 1000)
  const lastSlowAt =
    accepted.smoothedMps <= RESUME_MPS ? sample.t : core.lastSlowAt
  if (!resumes) {
    return {
      core: { ...core, center, fastSince, lastSlowAt },
      changed: false,
      since: sample.t,
    }
  }
  return {
    core: { ...initialPauseCore, anchor: sample },
    changed: true,
    since: lastSlowAt ?? fastSince ?? sample.t,
  }
}

const advanceMoving = (
  core: PauseCore,
  sample: GpsSample,
  speedMps: number
) => {
  const slowSince = speedMps < STOP_MPS ? (core.slowSince ?? sample.t) : null
  const anchor =
    core.anchor === null ||
    haversineM(core.anchor, sample) > RIDE_TUNING.stillRadiusM
      ? sample
      : core.anchor
  const slowLongEnough =
    slowSince !== null && sample.t - slowSince >= RIDE_TUNING.stopAfterS * 1000
  const stillLongEnough = sample.t - anchor.t >= RIDE_TUNING.stillWindowS * 1000
  const lastFastAt = speedMps > RESUME_MPS ? sample.t : core.lastFastAt
  if (!slowLongEnough && !stillLongEnough) {
    return {
      core: { ...core, slowSince, anchor, lastFastAt },
      changed: false,
      since: sample.t,
    }
  }
  const stillSince = Math.max(anchor.t, lastFastAt ?? anchor.t)
  return {
    core: {
      ...initialPauseCore,
      phase: 'autoPaused' as const,
      center: { lat: sample.lat, lon: sample.lon, n: 1 },
    },
    changed: true,
    since: Math.min(
      slowSince ?? sample.t,
      stillLongEnough ? stillSince : sample.t
    ),
  }
}

export type SustainedWindow = readonly {
  readonly t: number
  readonly v: number
}[]

export const pushSustained = (
  window: SustainedWindow,
  t: number,
  v: number
) => {
  const horizon = t - RIDE_TUNING.sustainedSpeedS * 1000
  const appended = [...window, { t, v }]
  const firstKept = appended.findLastIndex((entry) => entry.t <= horizon)
  const next = firstKept > 0 ? appended.slice(firstKept) : appended
  const oldest = next[0]
  const best =
    oldest !== undefined && oldest.t <= horizon
      ? Math.min(...next.map((entry) => entry.v))
      : 0
  return { window: next, best }
}
