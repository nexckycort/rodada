import { describe, expect, test } from 'bun:test'
import { PICO_Y_PLACA_RULES } from '@rodada/core'
import type { Notice } from '../reminders/plan'
import { mergeNotices, picoYPlacaNotices } from './notices'

const plan = (cities: readonly string[], plate: string | null) => ({
  bike: { id: 'bike', name: 'Gixxer', plate },
  cities: PICO_Y_PLACA_RULES.cities.filter((city) => cities.includes(city.id)),
  groups: {},
  evening: true,
  morning: true,
})

const at = (iso: string) => new Date(`${iso}:00-05:00`)

const noticeAt = (index: number): Notice => ({
  id: String(index),
  at: new Date(index),
  bikeId: 'bike',
  bikeName: 'Gixxer',
  items: [],
})

const times = (notices: readonly Notice[]) =>
  notices.map((notice) => notice.at.toISOString())

describe('picoYPlacaNotices', () => {
  test('warns the evening before and half an hour before it starts', () => {
    const notices = picoYPlacaNotices(
      plan(['medellin'], 'ABC12D'),
      at('2027-01-11T10:00')
    )
    expect(times(notices).slice(0, 2)).toEqual([
      '2027-01-12T00:00:00.000Z',
      '2027-01-12T09:30:00.000Z',
    ])
    expect(notices[0]?.items).toEqual([
      {
        type: 'pico-y-placa',
        when: 'tomorrow',
        city: 'Medellín',
        windows: [{ from: '05:00', to: '20:00' }],
        zoned: false,
      },
    ])
    expect(notices[1]?.items[0]).toMatchObject({ when: 'today' })
  })

  test('stays quiet while the measure is suspended', () => {
    expect(
      picoYPlacaNotices(
        plan(['medellin'], 'ABC12D'),
        at('2026-12-24T10:00')
      ).filter((notice) => notice.at < at('2027-01-11T00:00'))
    ).toEqual([])
  })

  test('says when the rule stops being confirmed instead of repeating it', () => {
    const notices = picoYPlacaNotices(
      plan(['bucaramanga'], 'ABC15D'),
      at('2026-12-29T10:00')
    )
    expect(times(notices)).toEqual(['2027-01-01T00:00:00.000Z'])
    expect(notices[0]?.items).toEqual([
      { type: 'pico-y-placa-expiring', city: 'Bucaramanga' },
    ])
  })

  test('warns about a day in doubt', () => {
    const items = picoYPlacaNotices(
      plan(['popayan'], 'ABC19D'),
      at('2026-12-27T10:00')
    ).flatMap((notice) => notice.items)
    expect(items[0]).toEqual({
      type: 'pico-y-placa-unconfirmed',
      when: 'tomorrow',
      city: 'Popayán',
    })
  })

  test('joins the cities of the same evening', () => {
    const notices = picoYPlacaNotices(
      { ...plan(['pereira', 'dosquebradas'], 'ABC12D'), morning: false },
      at('2027-01-03T10:00')
    )
    expect(notices[0]?.items).toHaveLength(2)
    expect(new Set(notices.map((notice) => notice.id)).size).toBe(
      notices.length
    )
  })

  test('does not wake anyone for a ban that ends at dawn', () => {
    const morning = picoYPlacaNotices(
      { ...plan(['pasto'], 'ABC19D'), evening: false },
      at('2026-12-25T10:00')
    ).filter((notice) => notice.at < at('2026-12-27T00:00'))
    expect(morning).toEqual([])
  })

  test('has nothing to say without a plate', () => {
    expect(
      picoYPlacaNotices(plan(['pereira'], null), at('2027-01-03T10:00'))
    ).toEqual([])
  })
})

describe('mergeNotices', () => {
  test('never schedules more than the system keeps', () => {
    const many = Array.from({ length: 60 }, (_, index) => noticeAt(index))
    const merged = mergeNotices(many.slice(0, 20), many)
    expect(merged).toHaveLength(60)
    expect(times(merged)).toEqual(times(merged).toSorted())
  })
})
