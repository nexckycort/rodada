import type { GpsSample } from '@rodada/core'

type Listener = (rideId: string, samples: readonly GpsSample[]) => void

const listeners = new Set<Listener>()

export const onSamples = (listener: Listener) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const emitSamples = (rideId: string, samples: readonly GpsSample[]) =>
  listeners.forEach((listener) => listener(rideId, samples))
