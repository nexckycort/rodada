import type { esRecording } from './es-recording.ts'

export const enRecording: typeof esRecording = {
  backToRide: 'Riding',
  notificationTitle: 'Rodada is recording your route',
  notificationMoving: 'Recording. Tap to go back to your ride.',
  notificationAutoPaused: "Auto-paused: we'll resume when you start moving.",
  notificationPaused: 'Recording paused.',
  permissionDenied: 'Rodada needs access to your location to record the ride.',
  gpsLost: 'Looking for GPS signal…',
  autoPaused: 'Auto-paused',
  paused: 'Paused',
  keepScreenOn: 'Keep the screen on',
  finishError: "Couldn't finish the ride. It's still recording; try again.",
}
