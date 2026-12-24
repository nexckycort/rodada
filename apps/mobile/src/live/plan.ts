export const SEND_EVERY_MS = 15_000

export type LiveShareState = {
  readonly id: string
  readonly url: string
  readonly expiresAt: number
  readonly stopping: boolean
}

export const isDue = (share: LiveShareState, lastSentAt: number, now: number) =>
  !share.stopping && now < share.expiresAt && now - lastSentAt >= SEND_EVERY_MS

export type LiveStep = 'keep' | 'stop' | 'forget'

export const nextStep = (
  share: LiveShareState,
  recorder: { readonly ready: boolean; readonly status: string },
  now: number
): LiveStep => {
  if (now >= share.expiresAt) return 'forget'
  if (share.stopping) return 'stop'
  return recorder.ready && recorder.status === 'idle' ? 'stop' : 'keep'
}
