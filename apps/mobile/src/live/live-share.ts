import type { GpsSample } from '@rodada/core'
import { Option, Schema } from 'effect'
import { randomUUID } from 'expo-crypto'
import { AppState } from 'react-native'
import { create } from 'zustand'
import { api } from '../lib/api'
import { onSamples } from '../recording/bus'
import { useRecorder } from '../recording/recorder'
import { getKv, setKv } from '../storage/db'
import { classifyError } from '../sync/errors'
import { isDue, type LiveShareState, nextStep } from './plan'

const LIVE_SHARE_KEY = 'live.share'

const RETRY_STOP_MS = 30_000

const decodeShare = Schema.decodeUnknownOption(
  Schema.fromJsonString(
    Schema.Struct({
      id: Schema.String,
      url: Schema.String,
      expiresAt: Schema.Number,
      stopping: Schema.Boolean,
    })
  )
)

export const useLiveShare = create(() => ({
  share: null as LiveShareState | null,
  waiting: false,
}))

const sender = { busy: false, lastSentAt: 0 }

const stopper: { timer: ReturnType<typeof setTimeout> | null } = { timer: null }

export const registerLiveShare = () => {
  const loaded = load().catch(() => undefined)
  onSamples((_, samples) => {
    const last = samples.at(-1)
    if (last) void loaded.then(() => send(last))
  })
  useRecorder.subscribe((state, previous) => {
    if (state.status !== previous.status || state.ready !== previous.ready)
      void loaded.then(settle)
  })
  AppState.addEventListener('change', (next) => {
    if (next === 'active') void loaded.then(settle)
  })
}

export const startLiveShare = async () => {
  const share = await api.live.start.request({ params: { id: randomUUID() } })
  sender.lastSentAt = 0
  await save({ ...share, stopping: false })
  const last = useRecorder.getState().lastSample
  if (last) void send(last)
  await settle()
  return share.url
}

export const stopLiveShare = async () => {
  const share = useLiveShare.getState().share
  if (!share) return
  if (!share.stopping) await save({ ...share, stopping: true })
  await settle()
}

export const resumeLiveShare = () => settle()

const load = async () => {
  const saved = await getKv(LIVE_SHARE_KEY)
  if (saved === null) return
  useLiveShare.setState({ share: Option.getOrNull(decodeShare(saved)) })
  await settle()
}

const save = async (share: LiveShareState | null) => {
  useLiveShare.setState({ share, waiting: false })
  await setKv(LIVE_SHARE_KEY, share && JSON.stringify(share))
}

const isCurrent = (id: string) => useLiveShare.getState().share?.id === id

const send = async (sample: GpsSample) => {
  const share = useLiveShare.getState().share
  if (!share || sender.busy) return
  if (!isDue(share, sender.lastSentAt, Date.now())) return
  sender.busy = true
  sender.lastSentAt = Date.now()
  const failure = await api.live.move
    .request({
      params: { id: share.id },
      payload: { lat: sample.lat, lon: sample.lon, at: Math.round(sample.t) },
    })
    .then(() => null, classifyError)
  sender.busy = false
  if (!isCurrent(share.id)) return
  if (failure === 'missing') return save(null)
  useLiveShare.setState({ waiting: failure !== null })
}

const settle = async () => {
  if (stopper.timer) clearTimeout(stopper.timer)
  stopper.timer = null
  const share = useLiveShare.getState().share
  if (!share) return
  const step = nextStep(share, useRecorder.getState(), Date.now())
  if (step === 'keep') return
  if (step === 'forget') return save(null)
  if (!share.stopping) await save({ ...share, stopping: true })
  const failure = await api.live.stop
    .request({ params: { id: share.id } })
    .then(() => null, classifyError)
  if (!isCurrent(share.id)) return
  if (failure === null || failure === 'missing') return save(null)
  if (failure === 'unauthorized')
    return useLiveShare.setState({ waiting: true })
  stopper.timer = setTimeout(() => void settle(), RETRY_STOP_MS)
}
