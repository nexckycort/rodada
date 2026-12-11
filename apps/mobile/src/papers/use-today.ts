import { useSyncExternalStore } from 'react'

const startOfDay = (date: Date) => {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

let today = startOfDay(new Date())
const listeners = new Set<() => void>()

const tick = () => {
  const next = startOfDay(new Date())
  if (next.getTime() !== today.getTime()) {
    today = next
    listeners.forEach((listener) => listener())
  }
}

setInterval(tick, 60_000).unref?.()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useToday = () => useSyncExternalStore(subscribe, () => today)
