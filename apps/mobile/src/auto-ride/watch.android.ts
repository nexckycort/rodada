import { type NativeModule, requireOptionalNativeModule } from 'expo'
import { AppRegistry } from 'react-native'
import { strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { dropNotARide } from './drop-ride'
import { recordUnderHold } from './hold'
import type { StartMode } from './settings'

declare class RodadaAutoRide extends NativeModule<{ onDiscard: () => void }> {
  isAvailable(): boolean
  enable(startsAlone: boolean, texts: Record<string, string>): Promise<void>
  disable(): Promise<void>
  setRecording(recording: boolean): void
  redeemStart(ticket: string): boolean
}

const HEADLESS_TASK = 'RodadaAutoRide'

const native = requireOptionalNativeModule<RodadaAutoRide>('RodadaAutoRide')

export const isTripWatchAvailable = () => native?.isAvailable() ?? false

export const startTripWatch = async (mode: StartMode) => {
  if (native === null) throw new Error('auto-ride-unavailable')
  await native.enable(mode === 'alone', {
    channel: strings.autoRide.notices.channel,
    askTitle: strings.autoRide.notices.askTitle,
    askBody: strings.autoRide.notices.askBody,
    askDismiss: strings.autoRide.notices.askDismiss,
    startedTitle: strings.autoRide.notices.startedTitle,
    startedBody: strings.autoRide.notices.startedBody,
    startedDismiss: strings.autoRide.notices.startedDismiss,
  })
}

export const stopTripWatch = async () => {
  await native?.disable()
}

export const redeemStart = async (ticket: string) =>
  native?.redeemStart(ticket) ?? false

export const registerTripWatch = () => {
  if (native === null) return
  AppRegistry.registerHeadlessTask(HEADLESS_TASK, () => recordUnderHold)
  native.addListener(
    'onDiscard',
    () => void dropNotARide().catch(() => undefined)
  )
  useRecorder.subscribe((state, previous) => {
    if (
      state.ready &&
      (state.status !== previous.status || state.ready !== previous.ready)
    )
      native.setRecording(state.status !== 'idle')
  })
}
