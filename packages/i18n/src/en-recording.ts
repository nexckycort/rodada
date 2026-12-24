import type { esRecording } from './es-recording.ts'

export const enRecording: typeof esRecording = {
  backToRide: 'Riding',
  notificationTitle: 'Rodada is recording your route',
  notificationMoving: 'Recording. Tap to go back to your ride.',
  notificationAutoPaused: "Auto-paused: we'll resume when you start moving.",
  notificationPaused: 'Recording paused.',
  permissionDenied: 'Rodada needs access to your location to record the ride.',
  alerts: {
    channel: 'Recording alerts',
    silent: {
      title: 'Your ride stopped recording',
      body: "We haven't received your location for 10 minutes. Tap to keep recording; everything before is saved.",
    },
    still: {
      title: 'Did you finish your ride?',
      body: "You haven't moved for 45 minutes and we're still recording. Tap to finish it, or ignore this.",
    },
  },
  gpsLost: 'Looking for GPS signal…',
  autoPaused: 'Auto-paused',
  paused: 'Paused',
  keepScreenOn: 'Keep the screen on',
  finishError: "Couldn't finish the ride. It's still recording; try again.",
}
