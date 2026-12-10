import { describe, expect, test } from 'bun:test'
import { insideCrop, planStops } from './stop-matching'

const detected = (startedAt: number, endedAt: number) => ({
  startedAt,
  endedAt,
  durationS: (endedAt - startedAt) / 1000,
  lat: 0,
  lon: 0,
})

const ids = () => {
  const counter = { value: 0 }
  return () => {
    counter.value += 1
    return `new-${counter.value}`
  }
}

describe('planStops', () => {
  test('keeps the id of the stored stop that overlaps the most', () => {
    const plan = planStops(
      [detected(100, 300)],
      [
        { id: 'a', startedAt: 0, endedAt: 120, labeled: false },
        { id: 'b', startedAt: 150, endedAt: 320, labeled: true },
      ],
      ids()
    )
    expect(plan.upserts.map((entry) => entry.id)).toEqual(['b'])
    expect(plan.deletes).toEqual(['a'])
  })

  test('creates new ids for stops nobody matched', () => {
    const plan = planStops([detected(0, 10), detected(50, 60)], [], ids())
    expect(plan.upserts.map((entry) => entry.id)).toEqual(['new-1', 'new-2'])
  })

  test('keeps photos attached when an ongoing stop grows after finishing', () => {
    const plan = planStops(
      [detected(100, 900)],
      [{ id: 'photo-stop', startedAt: 200, endedAt: 250, labeled: true }],
      ids()
    )
    expect(plan.upserts.map((entry) => entry.id)).toEqual(['photo-stop'])
    expect(plan.deletes).toEqual([])
  })

  test('never matches one stored stop twice', () => {
    const plan = planStops(
      [detected(0, 100), detected(90, 200)],
      [{ id: 'a', startedAt: 0, endedAt: 200, labeled: false }],
      ids()
    )
    expect(plan.upserts.map((entry) => entry.id)).toEqual(['a', 'new-1'])
  })

  test('keeps labeled stops that fall out of the analysis', () => {
    const plan = planStops(
      [],
      [{ id: 'oxxo', startedAt: 0, endedAt: 600, labeled: true }],
      ids()
    )
    expect(plan.deletes).toEqual([])
  })
})

describe('insideCrop', () => {
  test('without crop every stop is visible', () => {
    expect(insideCrop({ startedAt: 0, endedAt: 1 }, null)).toBe(true)
  })

  test('a stop touching the crop start stays visible', () => {
    expect(
      insideCrop({ startedAt: 0, endedAt: 100 }, { from: 100, to: 500 })
    ).toBe(true)
    expect(
      insideCrop({ startedAt: 0, endedAt: 99 }, { from: 100, to: 500 })
    ).toBe(false)
  })
})
