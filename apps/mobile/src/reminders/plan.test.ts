import { describe, expect, test } from 'bun:test'
import { isoDay } from '../garage/days'
import { planReminders, type ReminderSubject, ridingPace } from './plan'

const now = new Date(2026, 11, 24, 10)

const ALL = { documents: true, services: true, odometer: true }

const subject = (changes: Partial<ReminderSubject> = {}): ReminderSubject => ({
  bikeId: 'bike',
  bikeName: 'Gixxer',
  odometerKm: 11_000,
  kmPerDay: 40,
  garage: { services: [], fuel: [], expenses: [], documents: [], plans: [] },
  ...changes,
})

const soat = (expiresOn: string) => ({
  id: 'soat',
  bikeId: 'bike',
  editedAt: 1,
  data: {
    type: 'document' as const,
    kind: 'soat',
    name: null,
    expiresOn,
    cost: null,
    note: null,
  },
})

const oil = (odometerKm: number) => ({
  id: 'oil',
  bikeId: 'bike',
  editedAt: 1,
  data: {
    type: 'service' as const,
    kind: 'oil',
    performedAt: new Date(2026, 11, 1).getTime(),
    odometerKm,
    cost: null,
    workshop: null,
    note: null,
  },
})

const garage = (changes: Partial<ReminderSubject['garage']>) => ({
  ...subject().garage,
  ...changes,
})

const days = (subjects: readonly ReminderSubject[], settings = ALL) =>
  planReminders(subjects, settings, now).map((notice) => isoDay(notice.at))

describe('planReminders', () => {
  test('warns ahead of the SOAT expiring, skipping days already gone', () => {
    const notices = planReminders(
      [subject({ garage: garage({ documents: [soat('2027-01-10')] }) })],
      ALL,
      now
    )
    expect(notices.map((notice) => isoDay(notice.at))).toEqual([
      '2026-12-26',
      '2027-01-03',
      '2027-01-07',
      '2027-01-09',
      '2027-01-10',
    ])
    expect(notices[0]?.at.getHours()).toBe(9)
  })

  test('insists every Saturday once a document expired', () => {
    expect(
      days([subject({ garage: garage({ documents: [soat('2026-12-01')] }) })])
    ).toEqual(['2026-12-26'])
  })

  test('only the newest SOAT counts', () => {
    expect(
      days([
        subject({
          garage: garage({
            documents: [soat('2026-12-01'), soat('2027-12-01')],
          }),
        }),
      ])
    ).not.toContain('2026-12-26')
  })

  test('estimates the oil change from how much the rider rides', () => {
    expect(
      days([subject({ garage: garage({ services: [oil(9000)] }) })])
    ).toEqual(['2027-01-11', '2027-01-18'])
  })

  test('asks for the odometer when no ride keeps it up to date', () => {
    expect(
      days([
        subject({ kmPerDay: null, garage: garage({ services: [oil(9000)] }) }),
      ])
    ).toContain('2027-01-01')
  })

  test('joins what falls on the same day into one notice', () => {
    const notices = planReminders(
      [
        subject({
          odometerKm: 20_000,
          garage: garage({
            documents: [soat('2026-12-01')],
            services: [oil(9000)],
          }),
        }),
      ],
      ALL,
      now
    )
    expect(notices).toHaveLength(1)
    expect(notices[0]?.items).toHaveLength(2)
  })

  test('respects what the rider turned off', () => {
    expect(
      days([subject({ garage: garage({ documents: [soat('2027-01-10')] }) })], {
        ...ALL,
        documents: false,
      })
    ).toEqual([])
  })
})

test('ridingPace needs rides and never assumes less than a week', () => {
  expect(ridingPace(0, null, now.getTime())).toBeNull()
  expect(ridingPace(70_000, now.getTime() - 1000, now.getTime())).toBe(10)
})
