import { lerp, pathAt, type ReplayPoint } from './path.ts'
import { mercator } from './projection.ts'
import type { ReplayCamera } from './replay.ts'
import { REPLAY_FPS, REPLAY_TUNING } from './tuning.ts'

const DEG = 180 / Math.PI

export const headingsAlong = (
  points: readonly ReplayPoint[],
  positions: readonly number[],
  acrossM: number,
  stepM: number
) => {
  const ahead = Math.max(1, (acrossM * REPLAY_TUNING.lookAhead) / stepM)
  const behind = Math.max(1, (acrossM * REPLAY_TUNING.lookBehind) / stepM)
  const state = { heading: 0, known: false }
  const raw = positions.map((position) => {
    const from = mercator(pathAt(points, position - behind))
    const to = mercator(pathAt(points, position + ahead))
    const east = to.x - from.x
    const north = from.y - to.y
    if (Math.hypot(east, north) < 1e-9) return state.heading
    const heading = Math.atan2(east, north) * DEG
    state.heading = state.known
      ? state.heading + shortestTurn(state.heading, heading)
      : heading
    state.known = true
    return state.heading
  })
  return settle(settle(raw).reverse()).reverse()
}

export const shortestTurn = (from: number, to: number) =>
  ((((to - from) % 360) + 540) % 360) - 180

const settle = (values: readonly number[]) => {
  const follow =
    1 - Math.exp(-1 / (REPLAY_FPS * REPLAY_TUNING.headingSmoothingS))
  const state = { value: values[0] ?? 0 }
  return values.map((value) => {
    state.value += (value - state.value) * follow
    return state.value
  })
}

export const blendCamera = (
  from: ReplayCamera,
  to: ReplayCamera,
  share: number
): ReplayCamera => {
  const eased = share * share * share * (share * (share * 6 - 15) + 10)
  const acrossM = from.acrossM * (to.acrossM / from.acrossM) ** eased
  const zoomed = to.acrossM - from.acrossM
  const moved =
    Math.abs(zoomed) > from.acrossM * 0.01
      ? (acrossM - from.acrossM) / zoomed
      : eased
  return {
    center: {
      lat: lerp(from.center.lat, to.center.lat, moved),
      lon: lerp(from.center.lon, to.center.lon, moved),
    },
    heading: from.heading + shortestTurn(from.heading, to.heading) * eased,
    pitch: lerp(from.pitch, to.pitch, eased),
    acrossM,
  }
}
