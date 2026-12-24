import type { GpsSample } from '@rodada/core'

const MINUTE = 60_000

export const SILENT_AFTER_MS = 10 * MINUTE
export const STILL_AFTER_MS = 45 * MINUTE

const REFRESH_MS = 2 * MINUTE
const MOVING_MPS = 2.5

export type WatchState = {
  readonly silentSetAt: number
  readonly stillSetAt: number
}

export const initialWatch: WatchState = { silentSetAt: 0, stillSetAt: 0 }

export const watchStep = (
  state: WatchState,
  samples: readonly GpsSample[],
  now: number
) => {
  const moving = samples.some((sample) => (sample.speed ?? 0) > MOVING_MPS)
  const silent = now - state.silentSetAt >= REFRESH_MS
  const still =
    state.stillSetAt === 0 || (moving && now - state.stillSetAt >= REFRESH_MS)
  return {
    silent,
    still,
    state: {
      silentSetAt: silent ? now : state.silentSetAt,
      stillSetAt: still ? now : state.stillSetAt,
    },
  }
}
