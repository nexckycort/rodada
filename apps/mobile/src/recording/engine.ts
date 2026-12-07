import {
  type GpsSample,
  haversineM,
  initialAutoPause,
  initialLive,
  type LatLon,
  type PauseInterval,
  type RecorderPhase,
  simplify,
  stepAutoPause,
  stepLive,
} from '@rodada/core'

const TRACK_MIN_STEP_M = 8
const TRACK_MAX_ACCURACY_M = 35
const TRACK_MAX_POINTS = 1500
const TRACK_SIMPLIFY_M = 6
const GPS_LOST_AFTER_MS = 20_000

export type Engine = {
  readonly autoPause: ReturnType<typeof initialAutoPause>
  readonly live: ReturnType<typeof initialLive>
  readonly autoPhase: 'moving' | 'autoPaused'
  readonly lastSample: GpsSample | null
  readonly track: readonly LatLon[]
}

export const startEngine = (startedAt: number): Engine => ({
  autoPause: initialAutoPause(),
  live: initialLive(startedAt),
  autoPhase: 'moving',
  lastSample: null,
  track: [],
})

export const ingest = (
  engine: Engine,
  samples: readonly GpsSample[],
  isPaused: (t: number) => boolean
) =>
  samples.reduce(
    (current, sample) => step(current, sample, isPaused(sample.t)),
    engine
  )

export const replay = (
  startedAt: number,
  samples: readonly GpsSample[],
  pauses: readonly PauseInterval[]
) => ingest(startEngine(startedAt), samples, (t) => insidePauses(t, pauses))

export const insidePauses = (t: number, pauses: readonly PauseInterval[]) =>
  pauses.some((pause) => t >= pause.from && t <= pause.to)

export const phaseOf = (
  engine: Engine,
  manuallyPaused: boolean
): RecorderPhase => (manuallyPaused ? 'paused' : engine.autoPhase)

export const isGpsLost = (lastSeenAt: number, now: number) =>
  now - lastSeenAt > GPS_LOST_AFTER_MS

const step = (
  engine: Engine,
  sample: GpsSample,
  manuallyPaused: boolean
): Engine => {
  if (engine.lastSample && sample.t <= engine.lastSample.t) return engine
  const auto = stepAutoPause(engine.autoPause, sample)
  return {
    autoPause: auto.state,
    autoPhase: auto.phase,
    live: stepLive(engine.live, sample, manuallyPaused ? 'paused' : auto.phase),
    lastSample: sample,
    track: extendTrack(engine.track, sample),
  }
}

const extendTrack = (track: readonly LatLon[], sample: GpsSample) => {
  if (sample.accuracy !== null && sample.accuracy > TRACK_MAX_ACCURACY_M)
    return track
  const last = track.at(-1)
  if (last && haversineM(last, sample) < TRACK_MIN_STEP_M) return track
  const next = [...track, { lat: sample.lat, lon: sample.lon }]
  if (next.length <= TRACK_MAX_POINTS) return next
  const simplified = simplify(next, TRACK_SIMPLIFY_M)
  if (simplified.length <= (TRACK_MAX_POINTS * 3) / 4) return simplified
  return simplified.filter(
    (_, index) => index % 2 === 0 || index === simplified.length - 1
  )
}
