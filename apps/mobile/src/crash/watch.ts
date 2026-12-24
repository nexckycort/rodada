import { CRASH_TUNING, type GpsSample } from '@rodada/core'
import { onSamples } from '../recording/bus'
import { useRecorder } from '../recording/recorder'
import { raiseAlarm } from './alarm'
import { eventName, saveEvent } from './events'
import { crashNative } from './native'
import { useCrashSettings } from './settings'
import {
  addHit,
  addTrack,
  initialTracker,
  type JudgedHit,
  judgeHits,
  toAccelSamples,
} from './tracker'

const watch = { active: false, tracker: initialTracker }

export const registerCrashWatch = () => {
  if (crashNative === null) return
  crashNative.addListener('onImpact', (event) => {
    if (watch.active)
      watch.tracker = addHit(watch.tracker, toAccelSamples(event.window))
  })
  onSamples((_, samples) => void follow(samples).catch(() => undefined))
  useRecorder.subscribe((state, previous) => {
    if (state.status !== 'recording' && previous.status === 'recording') stop()
  })
  useCrashSettings.subscribe((settings) => {
    if (!settings.enabled) stop()
  })
}

const follow = async (samples: readonly GpsSample[]) => {
  if (!useCrashSettings.getState().enabled) return
  if (!watch.active)
    watch.active = crashNative?.watch(CRASH_TUNING.triggerG) ?? false
  const now = Date.now()
  const judged = judgeHits(addTrack(watch.tracker, samples, now), now)
  watch.tracker = judged.tracker
  judged.decided.forEach((hit) => settle(hit, samples.at(-1)))
}

const stop = () => {
  if (!watch.active) return
  crashNative?.unwatch()
  watch.active = false
  watch.tracker = initialTracker
}

const settle = (hit: JudgedHit, last: GpsSample | undefined) => {
  const keepsEvent = useCrashSettings.getState().keepsEvents
  if (hit.verdict === 'crash')
    raiseAlarm({
      kind: 'crash',
      happenedAt: hit.impact.at,
      position: last ? { lat: last.lat, lon: last.lon, at: last.t } : null,
      event: keepsEvent ? eventName(hit) : null,
    })
  if (keepsEvent) void saveEvent(hit).catch(() => undefined)
}
