import { analyzeElevation } from './elevation.ts'
import { haversineM } from './geo.ts'
import { intervalCursor, unionIntervals } from './intervals.ts'
import { movingInterval } from './live.ts'
import type {
  DetectedStop,
  GpsSample,
  PauseInterval,
  RideAnalysis,
} from './model.ts'
import {
  advanceMotion,
  advancePause,
  initialMotion,
  initialPauseCore,
  pushSustained,
  type SustainedWindow,
} from './motion.ts'
import { buildSegments } from './segments.ts'
import { dropStaleStart } from './stale-start.ts'
import { RIDE_TUNING } from './tuning.ts'

type RideOptions = {
  readonly pauses?: readonly PauseInterval[] | undefined
  readonly crop?: PauseInterval | null | undefined
}

export const analyzeRide = (
  samples: readonly GpsSample[],
  options: RideOptions = {}
): RideAnalysis => {
  const { accepted, stopped, track, elevation, maxMps } = measureRide(
    samples,
    options
  )
  const stops = detectStops(accepted, stopped)
  const first = accepted[0]
  const last = accepted[accepted.length - 1]
  const elapsedS =
    first !== undefined && last !== undefined ? (last.t - first.t) / 1000 : 0
  const movingS = Math.min(track.movingS, elapsedS)
  return {
    stats: {
      distanceM: track.distanceM,
      elapsedS,
      movingS,
      stoppedS: elapsedS - movingS,
      avgMovingKmh: movingS > 0 ? (track.distanceM / movingS) * 3.6 : 0,
      avgTotalKmh: elapsedS > 0 ? (track.distanceM / elapsedS) * 3.6 : 0,
      maxKmh: maxMps * 3.6,
      elevationGainM: elevation.gainM,
      elevationLossM: elevation.lossM,
      minAltM: elevation.minAltM,
      maxAltM: elevation.maxAltM,
      stopCount: stops.length,
    },
    stops,
    segments: buildSegments(accepted, stopped),
    elevation: elevation.profile,
    bounds: first === undefined ? null : boundsOf(accepted),
  }
}

export const analyzableSamples = (
  samples: readonly GpsSample[],
  crop: PauseInterval | null | undefined
) => {
  const recorded = dropStaleStart(samples)
  return crop ? cropSamples(recorded, crop) : recorded
}

export const measureRide = (
  samples: readonly GpsSample[],
  options: RideOptions = {}
) => {
  const scan = scanSamples(analyzableSamples(samples, options.crop))
  const stopped = unionIntervals([
    ...scan.autoPauses,
    ...(options.pauses ?? []),
  ])
  const track = measureTrack(scan.accepted, stopped)
  return {
    accepted: scan.accepted,
    stopped,
    track,
    maxMps: scan.maxMps,
    elevation: analyzeElevation(
      scan.accepted.filter((_, index) => !track.stoppedSamples[index]),
      track.distances.filter((_, index) => !track.stoppedSamples[index])
    ),
  }
}

export const cropSamples = (
  samples: readonly GpsSample[],
  range: PauseInterval
) => samples.filter((sample) => sample.t >= range.from && sample.t <= range.to)

const scanSamples = (samples: readonly GpsSample[]) => {
  const accepted: GpsSample[] = []
  const autoPauses: PauseInterval[] = []
  const state = {
    motion: initialMotion,
    core: initialPauseCore,
    pausedSince: 0,
    maxMps: 0,
    sustained: [] as SustainedWindow,
  }
  for (const sample of samples) {
    const filtered = advanceMotion(state.motion, sample)
    state.motion = filtered.motion
    if (filtered.accepted === null) continue
    accepted.push(sample)
    const next = advancePause(state.core, filtered.accepted)
    state.core = next.core
    if (next.changed && next.core.phase === 'autoPaused') {
      state.pausedSince = next.since
    }
    if (next.changed && next.core.phase === 'moving') {
      autoPauses.push({ from: state.pausedSince, to: next.since })
    }
    const sustained = pushSustained(
      next.core.phase === 'moving' ? state.sustained : [],
      sample.t,
      filtered.accepted.rawMps
    )
    state.sustained = sustained.window
    state.maxMps = Math.max(state.maxMps, sustained.best)
  }
  const last = accepted[accepted.length - 1]
  if (state.core.phase === 'autoPaused' && last !== undefined) {
    autoPauses.push({ from: state.pausedSince, to: last.t })
  }
  return { accepted, autoPauses, maxMps: state.maxMps }
}

const measureTrack = (
  samples: readonly GpsSample[],
  stopped: readonly PauseInterval[]
) => {
  const stoppedAt = intervalCursor(stopped)
  const sampleStopped = intervalCursor(stopped)
  const stoppedSamples = samples.map((sample) => {
    const interval = sampleStopped(sample.t)
    return (
      interval !== null && sample.t > interval.from && sample.t < interval.to
    )
  })
  const totals = { distanceM: 0, movingS: 0 }
  const progress = samples.map((sample, index) => {
    const previous = samples[index - 1]
    if (previous === undefined) return { ...totals }
    if (stoppedAt((previous.t + sample.t) / 2) !== null) return { ...totals }
    const interval = movingInterval(previous, sample)
    totals.distanceM += interval.distanceM
    totals.movingS += interval.movingS
    return { ...totals }
  })
  return {
    ...totals,
    distances: progress.map((step) => step.distanceM),
    movingTimes: progress.map((step) => step.movingS),
    stoppedSamples,
  }
}

const detectStops = (
  samples: readonly GpsSample[],
  stopped: readonly PauseInterval[]
): DetectedStop[] => {
  const position = { index: 0 }
  const located = stopped.map((interval) => {
    while ((samples[position.index]?.t ?? Infinity) < interval.from) {
      position.index++
    }
    const inside: GpsSample[] = []
    for (let index = position.index; index < samples.length; index++) {
      const sample = samples[index]
      if (sample === undefined || sample.t > interval.to) break
      inside.push(sample)
    }
    const fallback = samples[position.index - 1] ?? samples[position.index]
    const points = inside.length > 0 ? inside : fallback ? [fallback] : []
    return {
      ...interval,
      lat:
        points.reduce((sum, p) => sum + p.lat, 0) / Math.max(1, points.length),
      lon:
        points.reduce((sum, p) => sum + p.lon, 0) / Math.max(1, points.length),
      weight: Math.max(1, inside.length),
      located: points.length > 0,
    }
  })
  return located
    .filter((stop) => stop.located)
    .reduce<typeof located>((merged, stop) => {
      const last = merged[merged.length - 1]
      if (
        last !== undefined &&
        (stop.from - last.to) / 1000 < RIDE_TUNING.stopMergeGapS &&
        haversineM(last, stop) < RIDE_TUNING.stopMergeDistanceM
      ) {
        const weight = last.weight + stop.weight
        merged[merged.length - 1] = {
          from: last.from,
          to: Math.max(last.to, stop.to),
          lat: (last.lat * last.weight + stop.lat * stop.weight) / weight,
          lon: (last.lon * last.weight + stop.lon * stop.weight) / weight,
          weight,
          located: true,
        }
        return merged
      }
      merged.push(stop)
      return merged
    }, [])
    .filter((stop) => (stop.to - stop.from) / 1000 >= RIDE_TUNING.minStopS)
    .map((stop) => ({
      startedAt: stop.from,
      endedAt: stop.to,
      durationS: (stop.to - stop.from) / 1000,
      lat: stop.lat,
      lon: stop.lon,
    }))
}

const boundsOf = (samples: readonly GpsSample[]) =>
  samples.reduce(
    (bounds, sample) => ({
      minLat: Math.min(bounds.minLat, sample.lat),
      minLon: Math.min(bounds.minLon, sample.lon),
      maxLat: Math.max(bounds.maxLat, sample.lat),
      maxLon: Math.max(bounds.maxLon, sample.lon),
    }),
    { minLat: Infinity, minLon: Infinity, maxLat: -Infinity, maxLon: -Infinity }
  )
