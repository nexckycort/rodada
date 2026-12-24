import { type CrashVerdict, type GpsSample, haversineM } from '@rodada/core'
import { Option, Schema } from 'effect'
import * as Device from 'expo-device'
import { Directory, File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { Platform } from 'react-native'
import { isoDay } from '../garage/days'
import type { JudgedHit } from './tracker'

const MAX_EVENTS = 40

const TRACK_AROUND_MS = 60_000

export type CrashAnswer = 'fell' | 'falseAlarm' | 'noAnswer'

const SavedEvent = Schema.Record(Schema.String, Schema.Unknown)

const decodeEvent = Schema.decodeUnknownOption(
  Schema.fromJsonString(SavedEvent)
)

const eventsDir = () => {
  const dir = new Directory(Paths.document, 'crash-events')
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true })
  return dir
}

const eventFiles = () =>
  eventsDir()
    .list()
    .filter((entry) => entry instanceof File)
    .sort((a, b) => a.name.localeCompare(b.name))

export const countEvents = () => eventFiles().length

export const eventName = (hit: JudgedHit) => `${Math.round(hit.impact.at)}.json`

export const saveEvent = async (hit: JudgedHit) => {
  await new File(eventsDir(), eventName(hit)).write(
    JSON.stringify(eventOf(hit))
  )
  eventFiles()
    .slice(0, -MAX_EVENTS)
    .forEach((file) => file.delete())
}

export const answerEvent = async (name: string, answer: CrashAnswer) => {
  const file = new File(eventsDir(), name)
  if (!file.exists) return
  const event = decodeEvent(await file.text())
  if (Option.isSome(event))
    await file.write(JSON.stringify({ ...event.value, answer }))
}

export const deleteEvents = () => {
  eventFiles().forEach((file) => file.delete())
}

export const exportEvents = async (title: string) => {
  const lines = await Promise.all(eventFiles().map((file) => file.text()))
  const file = new File(
    Paths.cache,
    `rodada-golpes-${isoDay(new Date())}.jsonl`
  )
  await file.write(lines.join('\n'))
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/octet-stream',
    dialogTitle: title,
    UTI: 'public.data',
  })
}

const eventOf = (hit: JudgedHit) => ({
  version: 1,
  verdict: hit.verdict satisfies CrashVerdict,
  answer: null,
  phone: `${Platform.OS} ${Device.modelName ?? ''}`.trim(),
  peakG: rounded(hit.impact.peakG),
  turnedDeg: hit.impact.turnedDeg && rounded(hit.impact.turnedDeg),
  freeFallMs: rounded(hit.impact.freeFallMs),
  accel: hit.accel.map((sample) => [
    Math.round(sample.t - hit.impact.at),
    rounded(sample.x),
    rounded(sample.y),
    rounded(sample.z),
  ]),
  gps: withoutPlaces(
    hit.track.filter(
      (sample) => Math.abs(sample.t - hit.impact.at) < TRACK_AROUND_MS
    ),
    hit.impact.at
  ),
})

const withoutPlaces = (track: readonly GpsSample[], at: number) =>
  track.map((sample, index) => ({
    t: Math.round(sample.t - at),
    kmh: sample.speed === null ? null : rounded(sample.speed * 3.6),
    movedM: rounded(haversineM(track[index - 1] ?? sample, sample)),
    accuracyM: sample.accuracy === null ? null : rounded(sample.accuracy),
  }))

const rounded = (value: number) => Math.round(value * 100) / 100
