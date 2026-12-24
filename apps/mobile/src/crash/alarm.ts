import { randomUUID } from 'expo-crypto'
import { create } from 'zustand'
import { language, strings } from '../i18n/strings'
import { hasBackend } from '../lib/backend'
import { type SosContact, useSosContacts } from '../sos/contacts'
import { answerEvent, type CrashAnswer } from './events'
import { crashNative } from './native'
import { hideNotices, onNoticeFine, showNotices } from './notices'
import { sendAlert, sendAllClear, useDelivery } from './outbox'

export const COUNTDOWN_MS = 60_000

type CrashPosition = {
  readonly lat: number
  readonly lon: number
  readonly at: number
}

type Crash = {
  readonly kind: 'crash' | 'test'
  readonly happenedAt: number
  readonly position: CrashPosition | null
  readonly event: string | null
}

export type CrashAlarm = Crash & {
  readonly phase: 'counting' | 'expired' | 'answered'
  readonly deadline: number
}

type AlarmState = { readonly alarm: CrashAlarm | null }

export const useCrashAlarm = create<AlarmState>(() => ({ alarm: null }))

export const isRinging = ({ alarm }: AlarmState) =>
  alarm?.phase === 'counting' || alarm?.phase === 'expired'

export const registerCrashAlarm = () => {
  crashNative?.addListener('onDeadline', () => void expire())
  crashNative?.addListener('onFine', () => void imFine())
  onNoticeFine(() => void imFine())
}

export const raiseAlarm = (crash: Crash) => {
  if (isRinging(useCrashAlarm.getState())) return
  useDelivery.setState({ delivery: 'none' })
  useCrashAlarm.setState({
    alarm: { ...crash, phase: 'counting', deadline: Date.now() + COUNTDOWN_MS },
  })
  const texts = alarmTexts(crash.kind, useSosContacts.getState().contacts[0])
  crashNative?.sound(COUNTDOWN_MS, texts)
  void showNotices(texts, COUNTDOWN_MS).catch(() => undefined)
}

export const testAlarm = () =>
  raiseAlarm({
    kind: 'test',
    happenedAt: Date.now(),
    position: null,
    event: null,
  })

export const imFine = async () => {
  const alarm = useCrashAlarm.getState().alarm
  if (alarm === null || alarm.phase === 'answered') return
  crashNative?.silence()
  useCrashAlarm.setState({
    alarm: alarm.event === null ? null : { ...alarm, phase: 'answered' },
  })
  await Promise.all([
    hideNotices().catch(() => undefined),
    alarm.phase === 'expired' && alarm.kind === 'crash' ? sendAllClear() : null,
  ])
}

export const explainAlarm = async (answer: CrashAnswer | null) => {
  const event = useCrashAlarm.getState().alarm?.event ?? null
  useCrashAlarm.setState({ alarm: null })
  if (event !== null && answer !== null) await answerEvent(event, answer)
}

export const alertableEmails = () =>
  hasBackend
    ? useSosContacts
        .getState()
        .contacts.flatMap((contact) => contact.email ?? [])
    : []

const expire = async () => {
  const alarm = useCrashAlarm.getState().alarm
  if (alarm?.phase !== 'counting') return
  useCrashAlarm.setState({ alarm: { ...alarm, phase: 'expired' } })
  if (alarm.kind === 'test') return
  const emails = alertableEmails()
  await Promise.all([
    alarm.event === null ? null : answerEvent(alarm.event, 'noAnswer'),
    emails.length === 0
      ? null
      : sendAlert({
          id: randomUUID(),
          emails,
          language,
          happenedAt: alarm.happenedAt,
          position: alarm.position,
        }),
  ])
}

const alarmTexts = (kind: Crash['kind'], contact: SosContact | undefined) => {
  const notice = strings.crash.notice
  if (kind === 'test')
    return {
      channel: notice.channel,
      countingTitle: notice.testTitle,
      countingBody: notice.testBody,
      expiredTitle: notice.testTitle,
      expiredBody: notice.testExpiredBody,
      fine: strings.crash.fine,
    }
  return {
    channel: notice.channel,
    countingTitle: notice.countingTitle,
    countingBody: notice.countingBody,
    expiredTitle: notice.expiredTitle,
    expiredBody: contact
      ? notice.expiredBodyWith(contact.name, contact.phone)
      : notice.expiredBody,
    fine: strings.crash.fine,
  }
}
