import type { StartMode } from './settings'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

export const END_AFTER_MS = 60 * MINUTE

export const CROP_TAIL_MS = MINUTE

export const QUIET_AFTER_NOTICE_MS = 30 * MINUTE

export const QUIET_AFTER_DISMISS_MS = 2 * HOUR

const CONTINUE_WITHIN_MS = 12 * HOUR

const DISCARD_WITHIN_MS = 10 * MINUTE

const VEHICLE_MPS = 6

const PARKED_RADIUS_M = 200

const MOVING_RADIUS_M = 1000

export const planExit = (input: {
  readonly speedMps: number | null
  readonly recording: boolean
  readonly quietUntil: number
  readonly now: number
  readonly mode: StartMode
}): { readonly step: 'wait' | StartMode; readonly radiusM: number } => {
  const inVehicle = (input.speedMps ?? 0) >= VEHICLE_MPS
  const radiusM = inVehicle ? MOVING_RADIUS_M : PARKED_RADIUS_M
  if (!inVehicle || input.recording || input.now < input.quietUntil)
    return { step: 'wait', radiusM }
  return { step: input.mode, radiusM }
}

export const notARide = (startedAt: number, now: number) =>
  now - startedAt < DISCARD_WITHIN_MS ? 'discard' : 'finish'

export const canContinue = (
  ended: { readonly rideId: string; readonly endedAt: number } | null,
  rideId: string,
  now: number
) => ended?.rideId === rideId && now - ended.endedAt < CONTINUE_WITHIN_MS

export const ACCESS_STEPS = [
  'location',
  'motion',
  'background',
  'notifications',
] as const

export type AccessStep = (typeof ACCESS_STEPS)[number]

export type Access = Record<AccessStep, 'granted' | 'askable' | 'blocked'>

export const missingAccess = (
  access: Access,
  platform: 'android' | 'ios',
  mode: StartMode
) => {
  const needed: Record<AccessStep, boolean> = {
    location: platform === 'ios' || mode === 'alone',
    motion: platform === 'android',
    background: platform === 'ios' || mode === 'alone',
    notifications: true,
  }
  return ACCESS_STEPS.filter(
    (step) => needed[step] && access[step] !== 'granted'
  )
}
