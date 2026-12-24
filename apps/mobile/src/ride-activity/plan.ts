import type { RecorderPhase } from '@rodada/core'
import { SILENT_AFTER_MS } from '../recording/watch-plan'

export const DISTANCE_EVERY_MS = 30_000

export const ALIVE_EVERY_MS = 2 * 60_000

export const SYSTEM_LIMIT_MS = 8 * 60 * 60_000

export type RideStatus = RecorderPhase | 'noGps'

export type RideGlance = {
  readonly status: RideStatus
  readonly distance: string
  readonly seenAt: number
}

type SentGlance = RideGlance & { readonly sentAt: number }

export const glanceOf = (
  state: {
    readonly phase: RecorderPhase
    readonly gpsLost: boolean
    readonly lastSample: { readonly t: number } | null
  },
  startedAt: number,
  distance: string
): RideGlance => ({
  status: state.gpsLost ? 'noGps' : state.phase,
  distance,
  seenAt: Math.max(startedAt, state.lastSample?.t ?? 0),
})

export const shouldSend = (sent: SentGlance, next: RideGlance, now: number) =>
  next.status !== sent.status ||
  next.seenAt - sent.seenAt >= ALIVE_EVERY_MS ||
  (next.distance !== sent.distance && now - sent.sentAt >= DISTANCE_EVERY_MS)

export const staleAt = (glance: RideGlance) => glance.seenAt + SILENT_AFTER_MS

export const canReopen = (openedAt: number | null, now: number) =>
  openedAt === null || now - openedAt >= SYSTEM_LIMIT_MS
