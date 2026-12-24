import type { Replay } from '@rodada/core'
import { createStore, type StoreApi } from 'zustand'

export const RATES = ['slow', 'normal', 'fast'] as const

export type Rate = (typeof RATES)[number]

export const RATE_VALUES: Record<Rate, number> = {
  slow: 0.5,
  normal: 1,
  fast: 2,
}

export type PlaybackState = {
  readonly timeS: number
  readonly playing: boolean
  readonly rate: Rate
}

export type Playback = {
  readonly replay: Replay
  readonly store: StoreApi<PlaybackState>
  readonly play: () => void
  readonly pause: () => void
  readonly seek: (timeS: number) => void
  readonly setRate: (rate: Rate) => void
}

export const createPlayback = (replay: Replay): Playback => {
  const store = createStore<PlaybackState>(() => ({
    timeS: 0,
    playing: false,
    rate: 'normal',
  }))
  return {
    replay,
    store,
    play: () =>
      store.setState((state) => ({
        playing: true,
        timeS: state.timeS >= replay.durationS ? 0 : state.timeS,
      })),
    pause: () => store.setState({ playing: false }),
    seek: (timeS) =>
      store.setState({
        timeS: Math.max(0, Math.min(replay.durationS, timeS)),
      }),
    setRate: (rate) => store.setState({ rate }),
  }
}
