import { type ReplayFrame, replayAt } from '@rodada/core'
import { createContext, use, useEffect } from 'react'
import { AccessibilityInfo } from 'react-native'
import { useStore } from 'zustand'
import type { Playback, PlaybackState } from './playback-state'

export const PlaybackContext = createContext<Playback | null>(null)

export const usePlayback = () => {
  const playback = use(PlaybackContext)
  if (!playback) throw new Error('usePlayback needs a PlaybackProvider')
  return playback
}

export const usePlaybackState = <T>(select: (state: PlaybackState) => T) =>
  useStore(usePlayback().store, select)

export const useFrame = (timesPerSecond: number, leadS = 0): ReplayFrame => {
  const { replay } = usePlayback()
  const step = usePlaybackState((state) =>
    state.timeS >= replay.durationS
      ? Infinity
      : Math.floor(state.timeS * timesPerSecond)
  )
  return replayAt(
    replay,
    Math.min(replay.durationS, step / timesPerSecond + leadS)
  )
}

export const useAutoplay = (ready: boolean) => {
  const { play } = usePlayback()
  useEffect(() => {
    if (!ready) return undefined
    const mounted = { current: true }
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (mounted.current && !reduced) play()
    })
    return () => {
      mounted.current = false
    }
  }, [ready, play])
}
