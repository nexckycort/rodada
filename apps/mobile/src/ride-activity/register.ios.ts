import type { LiveActivity } from 'expo-widgets'
import { AppState } from 'react-native'
import { formatDistance } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { type RecorderState, useRecorder } from '../recording/recorder'
import { usePreferences } from '../settings/preferences'
import { chosenPalettes, nativePalette } from '../theme/native-palette'
import {
  canReopen,
  glanceOf,
  type RideGlance,
  shouldSend,
  staleAt,
} from './plan'
import { rideActivity, type RideCardProps } from './ride-card'

type Shown = {
  readonly rideId: string
  readonly startedAt: number
  activity: LiveActivity<RideCardProps> | null
  openedAt: number | null
  sent: RideGlance & { readonly sentAt: number }
}

const card: { shown: Shown | null; swept: boolean; closing: boolean } = {
  shown: null,
  swept: false,
  closing: false,
}

export const registerRideActivity = () => {
  useRecorder.subscribe(syncQuietly)
  AppState.addEventListener('change', (next) => {
    if (next === 'active') reopenQuietly()
  })
}

const syncQuietly = () => void sync().catch(() => undefined)

const reopenQuietly = () => void reopen().catch(() => undefined)

const sync = async () => {
  const state = useRecorder.getState()
  if (card.closing || state.status === 'finishing') return
  if (state.status === 'idle') return state.ready ? close() : undefined
  if (state.rideId === null || state.startedAt === null) return
  if (card.shown?.rideId !== state.rideId)
    return open(state, state.rideId, state.startedAt)
  await update(state, card.shown)
}

const open = async (
  state: RecorderState,
  rideId: string,
  startedAt: number
) => {
  const now = Date.now()
  const shown: Shown = {
    rideId,
    startedAt,
    activity: null,
    openedAt: null,
    sent: { ...currentGlance(state, startedAt), sentAt: now },
  }
  card.shown = shown
  card.swept = false
  const [kept, ...extras] = rideActivity.getInstances()
  extras.forEach((extra) => void extra.end('immediate').catch(() => undefined))
  if (!kept) return start(shown)
  shown.activity = kept
  shown.openedAt = now
  await kept.update(propsOf(shown), new Date(staleAt(shown.sent)))
}

const start = (shown: Shown) => {
  if (AppState.currentState !== 'active') return
  const now = Date.now()
  shown.sent = {
    ...currentGlance(useRecorder.getState(), shown.startedAt),
    sentAt: now,
  }
  shown.activity = rideActivity.start(
    propsOf(shown),
    'rodada://record',
    new Date(staleAt(shown.sent))
  )
  shown.openedAt = now
}

const reopen = async () => {
  await sync()
  const shown = card.shown
  if (!shown || card.closing || !canReopen(shown.openedAt, Date.now())) return
  if (rideActivity.getInstances().length === 0) start(shown)
}

const update = async (state: RecorderState, shown: Shown) => {
  if (!shown.activity) return
  const now = Date.now()
  const next = currentGlance(state, shown.startedAt)
  if (!shouldSend(shown.sent, next, now)) return
  shown.sent = { ...next, sentAt: now }
  await shown.activity.update(propsOf(shown), new Date(staleAt(next)))
}

const close = async () => {
  if (card.swept) return
  card.closing = true
  card.shown = null
  const ended = await Promise.allSettled(
    rideActivity.getInstances().map((activity) => activity.end('immediate'))
  ).finally(() => {
    card.closing = false
  })
  card.swept = ended.every((result) => result.status === 'fulfilled')
  if (useRecorder.getState().status !== 'idle') await sync()
}

const currentGlance = (state: RecorderState, startedAt: number) =>
  glanceOf(
    state,
    startedAt,
    formatDistance(
      state.live.distanceM,
      locale,
      usePreferences.getState().units
    )
  )

const propsOf = (shown: Shown): RideCardProps => ({
  startedAt: shown.startedAt,
  seenAt: shown.sent.seenAt,
  status: shown.sent.status,
  statusText: strings.rides.record.status[shown.sent.status],
  staleText: strings.widget.activityStale,
  distance: shown.sent.distance,
  palettes: chosenPalettes(),
  island: nativePalette('dark'),
})
