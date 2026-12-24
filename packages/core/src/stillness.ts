import { haversineM } from './geo.ts'
import type { GpsSample, LatLon } from './model.ts'
import { STILLNESS_TUNING } from './tuning.ts'

export type Stillness = {
  readonly anchor: LatLon | null
  readonly since: number | null
  readonly until: number
}

export const initialStillness: Stillness = {
  anchor: null,
  since: null,
  until: 0,
}

export const stepStillness = (
  state: Stillness,
  sample: GpsSample
): Stillness => {
  if (
    sample.accuracy !== null &&
    sample.accuracy > STILLNESS_TUNING.maxAccuracyM
  )
    return state.since === null ? state : { ...state, until: sample.t }
  if (
    state.anchor === null ||
    haversineM(state.anchor, sample) > STILLNESS_TUNING.radiusM
  )
    return { anchor: sample, since: sample.t, until: sample.t }
  return { ...state, until: sample.t }
}

export const stillMs = (state: Stillness) =>
  state.since === null ? 0 : state.until - state.since
