export type RecoveryPlan =
  | 'idle'
  | 'stopOrphanTask'
  | 'resume'
  | 'resumeAndRestartTask'

export const recoveryPlan = (input: {
  readonly hasActiveRide: boolean
  readonly taskRunning: boolean
  readonly canTrack: boolean
}): RecoveryPlan => {
  if (!input.hasActiveRide) return input.taskRunning ? 'stopOrphanTask' : 'idle'
  if (input.taskRunning || !input.canTrack) return 'resume'
  return 'resumeAndRestartTask'
}
