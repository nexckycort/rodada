import { haversineM } from './geo.ts'
import type { GpsSample, LiveStats, RecorderPhase } from './model.ts'
import {
  type Motion,
  type PauseCore,
  type SustainedWindow,
  advanceMotion,
  advancePause,
  initialMotion,
  initialPauseCore,
  pushSustained,
} from './motion.ts'
import { RIDE_TUNING } from './tuning.ts'

export type AutoPauseState = {
  readonly motion: Motion
  readonly core: PauseCore
}

export const initialAutoPause = (): AutoPauseState => ({
  motion: initialMotion,
  core: initialPauseCore,
})

export const stepAutoPause = (state: AutoPauseState, sample: GpsSample) => {
  const filtered = advanceMotion(state.motion, sample)
  if (filtered.accepted === null) {
    return {
      state: { ...state, motion: filtered.motion },
      phase: state.core.phase,
      changed: false,
    }
  }
  const next = advancePause(state.core, filtered.accepted)
  return {
    state: { motion: filtered.motion, core: next.core },
    phase: next.core.phase,
    changed: next.changed,
  }
}

export type LiveState = {
  readonly startedAt: number
  readonly motion: Motion
  readonly distanceM: number
  readonly movingS: number
  readonly currentMps: number
  readonly maxMps: number
  readonly sustained: SustainedWindow
}

export const initialLive = (startedAt: number): LiveState => ({
  startedAt,
  motion: initialMotion,
  distanceM: 0,
  movingS: 0,
  currentMps: 0,
  maxMps: 0,
  sustained: [],
})

export const stepLive = (
  state: LiveState,
  sample: GpsSample,
  phase: RecorderPhase
): LiveState => {
  const filtered = advanceMotion(state.motion, sample)
  const accepted = filtered.accepted
  if (accepted === null) return { ...state, motion: filtered.motion }
  const moving = phase === 'moving'
  const interval =
    moving && accepted.previous !== null
      ? movingInterval(accepted.previous, accepted.sample)
      : { distanceM: 0, movingS: 0 }
  const sustained = pushSustained(
    moving ? state.sustained : [],
    sample.t,
    accepted.rawMps
  )
  return {
    startedAt: state.startedAt,
    motion: filtered.motion,
    distanceM: state.distanceM + interval.distanceM,
    movingS: state.movingS + interval.movingS,
    currentMps: moving ? accepted.smoothedMps : 0,
    maxMps: Math.max(state.maxMps, sustained.best),
    sustained: sustained.window,
  }
}

export const liveStats = (state: LiveState, now: number): LiveStats => ({
  distanceM: state.distanceM,
  elapsedS: Math.max(0, (now - state.startedAt) / 1000),
  movingS: state.movingS,
  currentKmh: state.currentMps * 3.6,
  maxKmh: state.maxMps * 3.6,
  avgMovingKmh: state.movingS > 0 ? (state.distanceM / state.movingS) * 3.6 : 0,
})

export const movingInterval = (a: GpsSample, b: GpsSample) => {
  const seconds = (b.t - a.t) / 1000
  const distanceM = haversineM(a, b)
  const speed = distanceM / Math.max(seconds, 0.001)
  if (speed > RIDE_TUNING.maxSpeedMps) return { distanceM: 0, movingS: 0 }
  if (seconds <= RIDE_TUNING.gapS) return { distanceM, movingS: seconds }
  if (speed * 3.6 < RIDE_TUNING.stopSpeedKmh)
    return { distanceM: 0, movingS: 0 }
  return { distanceM, movingS: seconds }
}
