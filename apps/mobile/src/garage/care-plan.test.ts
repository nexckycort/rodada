import { describe, expect, test } from 'bun:test'
import type { PlanEntry, ServiceEntry } from '@rodada/contracts'
import { carePlan, estimatedDueDate } from './care-plan'

const today = new Date(2026, 11, 24, 10)

const service = (changes: Partial<ServiceEntry>) => ({
  id: crypto.randomUUID(),
  bikeId: 'bike',
  editedAt: 1,
  data: {
    type: 'service' as const,
    kind: 'oil',
    performedAt: new Date(2026, 10, 24, 12).getTime(),
    odometerKm: 10_000,
    cost: null,
    workshop: null,
    note: null,
    ...changes,
  },
})

const plan = (changes: Partial<PlanEntry>) => ({
  id: crypto.randomUUID(),
  bikeId: 'bike',
  editedAt: 1,
  data: {
    type: 'plan' as const,
    kind: 'oil',
    name: null,
    everyKm: 3000,
    everyMonths: null,
    enabled: true,
    ...changes,
  },
})

const item = (
  garage: Parameters<typeof carePlan>[0],
  odometerKm: number,
  kind = 'oil'
) =>
  carePlan(garage, odometerKm, today).find(
    (candidate) => candidate.kind === kind
  )

describe('carePlan', () => {
  test('counts down by distance and by time, and the closest one rules', () => {
    const oil = item({ plans: [], services: [service({})] }, 11_000)
    expect(oil).toMatchObject({ dueInKm: 2000, status: 'ok' })
    expect(oil?.dueInDays).toBe(151)
    expect(item({ plans: [], services: [service({})] }, 12_700)).toMatchObject({
      status: 'soon',
      dueInKm: 300,
    })
  })

  test('is due past the distance even if the months are not over', () => {
    expect(item({ plans: [], services: [service({})] }, 13_200)).toMatchObject({
      status: 'due',
      dueInKm: -200,
    })
  })

  test('works by date alone when the service has no odometer', () => {
    const old = service({
      odometerKm: null,
      performedAt: new Date(2026, 4, 1).getTime(),
    })
    expect(item({ plans: [], services: [old] }, 13_200)).toMatchObject({
      status: 'due',
      dueInKm: null,
    })
  })

  test('uses the interval the rider chose, or none when turned off', () => {
    const services = [service({})]
    expect(
      item({ plans: [plan({ everyKm: 1500 })], services }, 11_600)?.status
    ).toBe('due')
    expect(
      item({ plans: [plan({ enabled: false })], services }, 11_600)
    ).toBeUndefined()
  })

  test('counts an old "tires" service for both tyres', () => {
    const garage = { plans: [], services: [service({ kind: 'tires' })] }
    expect(item(garage, 11_000, 'tire-front')?.dueInKm).toBe(14_000)
    expect(item(garage, 11_000, 'tire-rear')?.dueInKm).toBe(9000)
  })

  test('puts the urgent first and what was never recorded last', () => {
    const plans = carePlan(
      { plans: [], services: [service({ kind: 'chain-lube' }), service({})] },
      11_000,
      today
    )
    expect(plans[0]?.kind).toBe('chain-lube')
    expect(plans.at(-1)?.status).toBe('unknown')
  })
})

describe('estimatedDueDate', () => {
  test('turns the remaining distance into days at the riding pace', () => {
    expect(
      estimatedDueDate({ dueInKm: 300, dueInDays: 90 }, 30, today)?.getDate()
    ).toBe(3)
  })

  test('has no date without a pace nor months', () => {
    expect(
      estimatedDueDate({ dueInKm: 300, dueInDays: null }, null, today)
    ).toBeNull()
  })
})
