import { randomUUID } from 'expo-crypto'
import * as Location from 'expo-location'
import {
  addNotificationResponseReceivedListener,
  dismissNotificationAsync,
  scheduleNotificationAsync,
  setNotificationCategoryAsync,
} from 'expo-notifications'
import * as TaskManager from 'expo-task-manager'
import { strings } from '../i18n/strings'
import { recoverActiveRide, useRecorder } from '../recording/recorder'
import { getKv, setKv } from '../storage/db'
import { dropNotARide } from './drop-ride'
import { planExit, QUIET_AFTER_DISMISS_MS, QUIET_AFTER_NOTICE_MS } from './plan'
import { type StartMode, useAutoRide } from './settings'

const EXIT_TASK = 'rodada-auto-ride-exit'

const PARKED_RADIUS_M = 200

const QUIET_KEY = 'autoRide.quietUntil'

const TICKET_KEY = 'autoRide.ticket'

const ASK = 'auto-ride-ask'

const STARTED = 'auto-ride-started'

const NOT_A_RIDE = 'not-a-ride'

type Fence = {
  readonly latitude: number
  readonly longitude: number
  readonly radius: number
}

export const isTripWatchAvailable = () => true

export const startTripWatch = async (_mode: StartMode) => {
  void Promise.all([
    offerDismissal(ASK, strings.autoRide.notices.askDismiss),
    offerDismissal(STARTED, strings.autoRide.notices.startedDismiss),
  ]).catch(() => undefined)
  await watchFrom(await Location.getCurrentPositionAsync(), PARKED_RADIUS_M)
}

export const stopTripWatch = async () => {
  if (await Location.hasStartedGeofencingAsync(EXIT_TASK))
    await Location.stopGeofencingAsync(EXIT_TASK)
}

export const redeemStart = async (ticket: string) => {
  if ((await getKv(TICKET_KEY)) !== ticket) return false
  await setKv(TICKET_KEY, null)
  return true
}

export const registerTripWatch = () => {
  TaskManager.defineTask<{ eventType: Location.GeofencingEventType }>(
    EXIT_TASK,
    async (body) => {
      if (body.data?.eventType === Location.GeofencingEventType.Exit)
        await leftFence()
    }
  )
  addNotificationResponseReceivedListener((response) => {
    if (response.actionIdentifier !== NOT_A_RIDE) return
    void setKv(QUIET_KEY, String(Date.now() + QUIET_AFTER_DISMISS_MS))
    if (response.notification.request.identifier === STARTED)
      void dropNotARide().catch(() => undefined)
  })
  useRecorder.subscribe((state, previous) => {
    if (state.status !== 'idle' || previous.status === 'idle') return
    void dismissNotificationAsync(STARTED)
    if (useAutoRide.getState().enabled)
      void startTripWatch(useAutoRide.getState().mode).catch(() => undefined)
  })
}

const leftFence = async () => {
  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  })
  await recoverActiveRide()
  const now = Date.now()
  const plan = planExit({
    speedMps: position.coords.speed,
    recording: useRecorder.getState().status !== 'idle',
    quietUntil: Number((await getKv(QUIET_KEY)) ?? 0),
    now,
    mode: useAutoRide.getState().mode,
  })
  await watchFrom(position, plan.radiusM)
  if (plan.step === 'wait') return
  await setKv(QUIET_KEY, String(now + QUIET_AFTER_NOTICE_MS))
  if (plan.step === 'alone' && (await startAlone())) return
  await ask()
}

const watchFrom = (position: Location.LocationObject, radius: number) => {
  const fence: Fence = {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    radius,
  }
  return Location.startGeofencingAsync(EXIT_TASK, [
    { ...fence, identifier: 'here', notifyOnEnter: false, notifyOnExit: true },
  ])
}

const startAlone = async () => {
  await useRecorder
    .getState()
    .start()
    .catch(() => undefined)
  if (useRecorder.getState().status !== 'recording') return false
  await scheduleNotificationAsync({
    identifier: STARTED,
    content: {
      title: strings.autoRide.notices.startedTitle,
      body: strings.autoRide.notices.startedBody,
      categoryIdentifier: STARTED,
      data: { open: 'record' },
    },
    trigger: null,
  })
  return true
}

const ask = async () => {
  const ticket = randomUUID()
  await setKv(TICKET_KEY, ticket)
  await scheduleNotificationAsync({
    identifier: ASK,
    content: {
      title: strings.autoRide.notices.askTitle,
      body: strings.autoRide.notices.askBody,
      categoryIdentifier: ASK,
      data: { open: 'record', start: ticket },
    },
    trigger: null,
  })
}

const offerDismissal = (category: string, title: string) =>
  setNotificationCategoryAsync(category, [
    {
      identifier: NOT_A_RIDE,
      buttonTitle: title,
      options: { opensAppToForeground: false },
    },
  ])
