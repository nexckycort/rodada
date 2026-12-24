import type { Replay } from '@rodada/core'
import { type ReactNode, useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { createPlayback, RATE_VALUES } from './playback-state'
import { PlaybackContext } from './use-playback'

export function PlaybackProvider({
  replay,
  children,
}: {
  replay: Replay
  children: ReactNode
}) {
  const [playback] = useState(() => createPlayback(replay))
  const playing = useStore(playback.store, (state) => state.playing)
  useEffect(() => {
    if (!playing) return undefined
    const clock = { last: performance.now(), request: 0 }
    const advance = () => {
      const now = performance.now()
      const elapsedS = (now - clock.last) / 1000
      clock.last = now
      const state = playback.store.getState()
      const timeS = Math.min(
        replay.durationS,
        state.timeS + elapsedS * RATE_VALUES[state.rate]
      )
      playback.store.setState({ timeS, playing: timeS < replay.durationS })
      clock.request = requestAnimationFrame(advance)
    }
    clock.request = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(clock.request)
  }, [playback, playing, replay])
  return <PlaybackContext value={playback}>{children}</PlaybackContext>
}
