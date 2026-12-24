import {
  type AccelSample,
  type CrashVerdict,
  type GpsSample,
  type Impact,
  judgeCrash,
  measureImpact,
} from '@rodada/core'

const KEEP_MS = 3 * 60_000

const FIELDS = 4

export type Hit = {
  readonly impact: Impact
  readonly accel: readonly AccelSample[]
}

export type Tracker = {
  readonly track: readonly GpsSample[]
  readonly clockSkewMs: number | null
  readonly hits: readonly Hit[]
}

export type JudgedHit = Hit & {
  readonly verdict: CrashVerdict
  readonly track: readonly GpsSample[]
}

export const initialTracker: Tracker = {
  track: [],
  clockSkewMs: null,
  hits: [],
}

export const toAccelSamples = (
  flat: readonly number[]
): readonly AccelSample[] =>
  Array.from({ length: Math.floor(flat.length / FIELDS) }, (_, index) => ({
    t: flat[index * FIELDS] ?? 0,
    x: flat[index * FIELDS + 1] ?? 0,
    y: flat[index * FIELDS + 2] ?? 0,
    z: flat[index * FIELDS + 3] ?? 0,
  }))

export const addHit = (
  tracker: Tracker,
  accel: readonly AccelSample[]
): Tracker => {
  const impact = measureImpact(accel)
  if (impact === null) return tracker
  return { ...tracker, hits: [...tracker.hits, { impact, accel }] }
}

export const addTrack = (
  tracker: Tracker,
  samples: readonly GpsSample[],
  now: number
): Tracker => ({
  ...tracker,
  track: [...tracker.track, ...samples].filter(
    (sample) => sample.t > (samples.at(-1)?.t ?? 0) - KEEP_MS
  ),
  clockSkewMs: samples.reduce<number | null>(
    (skew, sample) => Math.min(skew ?? Infinity, now - sample.t),
    tracker.clockSkewMs
  ),
})

export const judgeHits = (tracker: Tracker, now: number) => {
  const track = tracker.track.map((sample) => ({
    ...sample,
    t: sample.t + (tracker.clockSkewMs ?? 0),
  }))
  const judged = tracker.hits.map((hit): JudgedHit => ({
    ...hit,
    track,
    verdict: judgeCrash(hit.impact, track, now),
  }))
  return {
    tracker: {
      ...tracker,
      hits: tracker.hits.filter(
        (_, index) => judged[index]?.verdict === 'pending'
      ),
    },
    decided: judged.filter((hit) => hit.verdict !== 'pending'),
  }
}
