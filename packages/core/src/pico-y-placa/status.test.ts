import { describe, expect, test } from 'bun:test'
import { isColombianMotorcyclePlate, plateDigit } from './plate.ts'
import { PICO_Y_PLACA_RULES } from './rules.ts'
import { cityDay } from './status.ts'

const cityOf = (id: string) => {
  const city = PICO_Y_PLACA_RULES.cities.find((entry) => entry.id === id)
  if (city === undefined) throw new Error(id)
  return city
}

const on = (
  id: string,
  day: string,
  plate: string | null,
  group: string | null = null
) => cityDay(cityOf(id), { plate, group }, day)

const verdict = (id: string, day: string, plate: string | null) =>
  on(id, day, plate).verdict

const noticeKinds = (day: string) =>
  on('bucaramanga', day, null).notices.map((notice) => notice.kind)

const pastoDigits = (day: string) => on('pasto', day, 'ABC10D').digits

const cucutaWindows = (group: string | null) => {
  const day = on('cucuta', '2026-12-24', 'ABC17D', group).verdict
  return day.type === 'restricted' ? day.windows : []
}

describe('plateDigit', () => {
  test('tells the first number from the last, ignoring the final letter', () => {
    expect(plateDigit('ABC12D', 'first')).toBe(1)
    expect(plateDigit('ABC12D', 'last')).toBe(2)
    expect(plateDigit('abc-90 f', 'last')).toBe(0)
    expect(plateDigit(null, 'last')).toBeNull()
    expect(plateDigit('ABC', 'first')).toBeNull()
  })

  test('recognizes Colombian motorcycle plates only', () => {
    expect(isColombianMotorcyclePlate('fty 95g')).toBe(true)
    expect(isColombianMotorcyclePlate('ABC12')).toBe(true)
    expect(isColombianMotorcyclePlate('AB123C')).toBe(false)
    expect(isColombianMotorcyclePlate('A123BCD')).toBe(false)
    expect(isColombianMotorcyclePlate(null)).toBe(false)
  })
})

describe('Medellín', () => {
  test('restricts by the first number on working days', () => {
    expect(verdict('medellin', '2027-01-12', 'ABC19D')).toEqual({
      type: 'restricted',
      windows: [{ from: '05:00', to: '20:00' }],
      areas: [],
      reasons: [],
    })
    expect(verdict('medellin', '2027-01-12', 'ABC91D')).toMatchObject({
      type: 'free',
      why: 'digits',
    })
  })

  test('is suspended for the holidays and says so', () => {
    expect(verdict('medellin', '2026-12-22', 'ABC19D').type).toBe('restricted')
    expect(verdict('medellin', '2026-12-29', 'ABC19D')).toMatchObject({
      type: 'free',
      why: 'suspended',
    })
  })

  test('stops being certain when the semester may rotate', () => {
    expect(verdict('medellin', '2027-01-29', 'ABC72D').type).toBe('restricted')
    expect(verdict('medellin', '2027-02-01', 'ABC72D')).toMatchObject({
      type: 'unconfirmed',
      why: 'expired',
    })
    expect(verdict('medellin', '2026-07-31', 'ABC72D').type).toBe('unconfirmed')
  })
})

describe('Bucaramanga', () => {
  test('restricts by the last number, with its own Saturday hours', () => {
    expect(verdict('bucaramanga', '2026-12-24', 'ABC91D')).toMatchObject({
      type: 'restricted',
      windows: [{ from: '06:00', to: '20:00' }],
    })
    expect(verdict('bucaramanga', '2026-12-26', 'ABC92D')).toMatchObject({
      type: 'restricted',
      windows: [{ from: '09:00', to: '13:00' }],
    })
    expect(verdict('bucaramanga', '2026-12-25', 'ABC93D')).toMatchObject({
      type: 'free',
      why: 'holiday',
    })
  })

  test('is unconfirmed once the resolution ends', () => {
    expect(verdict('bucaramanga', '2027-01-04', 'ABC95D').type).toBe(
      'unconfirmed'
    )
  })

  test('lists the night ban only on its days', () => {
    expect(noticeKinds('2026-12-24')).toEqual(['zone', 'passenger'])
    expect(noticeKinds('2026-12-25')).toEqual(['night'])
    expect(noticeKinds('2026-12-28')).toEqual(['night', 'zone', 'passenger'])
  })
})

describe('Pasto', () => {
  test('rotates the digits every week and starts Saturdays in January', () => {
    expect(on('pasto', '2026-12-23', 'ABC11D').digits).toEqual([8, 9])
    expect(pastoDigits('2026-12-29')).toEqual([8, 9])
    expect(pastoDigits('2027-01-12')).toEqual([2, 3])
    expect(verdict('pasto', '2027-01-09', 'ABC18D')).toMatchObject({
      type: 'free',
      why: 'weekend',
    })
    expect(pastoDigits('2027-01-16')).toEqual([0, 1])
    expect(pastoDigits('2027-01-18')).toEqual([2, 3])
  })

  test('joins the bans on every motorcycle with the digits', () => {
    expect(verdict('pasto', '2026-12-24', 'ABC11D')).toMatchObject({
      type: 'restricted',
      windows: [{ from: '07:30', to: '24:00' }],
    })
    expect(verdict('pasto', '2026-12-24', 'ABC15D')).toMatchObject({
      type: 'restricted',
      windows: [{ from: '19:00', to: '24:00' }],
    })
    expect(verdict('pasto', '2026-12-25', null)).toMatchObject({
      type: 'restricted',
      windows: [{ from: '00:00', to: '24:00' }],
    })
    expect(verdict('pasto', '2026-12-26', 'ABC15D')).toMatchObject({
      type: 'restricted',
      windows: [{ from: '00:00', to: '04:00' }],
    })
  })
})

describe('Cúcuta', () => {
  test('depends on where the motorcycle is registered', () => {
    expect(cucutaWindows('local')).toHaveLength(3)
    expect(cucutaWindows('outside')).toEqual([{ from: '07:00', to: '20:00' }])
    expect(cucutaWindows(null)).toEqual([{ from: '07:00', to: '20:00' }])
  })
})

describe('Cities without certainty or without digits', () => {
  test('never present an expired rule as current', () => {
    expect(verdict('santa-marta', '2026-12-24', 'ABC12D').type).toBe(
      'unconfirmed'
    )
    expect(verdict('manizales', '2026-12-24', 'ABC12D').type).toBe(
      'unconfirmed'
    )
    expect(verdict('armenia', '2026-12-28', 'ABC15D').type).toBe('restricted')
    expect(verdict('armenia', '2026-12-29', 'ABC17D').type).toBe('unconfirmed')
  })

  test('doubt what only the press reports or the city does not say', () => {
    expect(verdict('popayan', '2026-12-24', 'ABC15D')).toMatchObject({
      type: 'unconfirmed',
      why: 'doubt',
    })
    expect(verdict('popayan', '2026-12-25', 'ABC17D').type).toBe('free')
    expect(verdict('dosquebradas', '2026-12-25', 'ABC82D')).toMatchObject({
      type: 'unconfirmed',
      why: 'holiday',
    })
  })

  test('are free of doubt when the digit would not apply anyway', () => {
    expect(verdict('popayan', '2026-12-24', 'ABC11D')).toMatchObject({
      type: 'free',
      why: 'digits',
    })
  })

  test('tell exempt cities from cities with other limits', () => {
    expect(verdict('bogota', '2026-12-24', null).type).toBe('exempt')
    expect(verdict('cali', '2026-12-24', null).type).toBe('exempt')
    expect(verdict('barranquilla', '2026-12-24', null).type).toBe('other')
  })

  test('ask for the plate when the digits matter', () => {
    expect(verdict('pereira', '2026-12-24', null).type).toBe('no-plate')
  })
})
