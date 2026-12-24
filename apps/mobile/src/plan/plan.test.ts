import { describe, expect, test } from 'bun:test'
import { RouteNotFound, RoutingLimitReached } from '@rodada/contracts'
import { es } from '@rodada/i18n'
import { routeData, shapeFromData } from '../routes/route-row'
import {
  addStop,
  EMPTY_DRAFT,
  MAX_STOPS,
  planInput,
  removeStop,
  tapMap,
} from './plan-draft'
import { planErrorText, planName, planNotes } from './plan-text'
import { toNewRoute } from './planned-route'

const HERE = { lat: 6.24, lon: -75.58 }
const JARDIN = { lat: 5.6, lon: -75.82, id: 'N1', name: 'Jardín' }
const km = (meters: number) => `${meters / 1000} km`

describe('plan draft', () => {
  test('is not ready without a start or a destination', () => {
    expect(planInput(EMPTY_DRAFT, HERE, 'es')).toBeNull()
    expect(planInput(addStop(EMPTY_DRAFT, JARDIN), null, 'es')).toBeNull()
  })

  test('a loop only needs a start', () => {
    const input = planInput({ ...EMPTY_DRAFT, trip: 'loop' }, HERE, 'es')
    expect(input?.trip).toEqual({
      type: 'loop',
      distanceM: 100_000,
      variant: 0,
    })
  })

  test('sends the stops in order and only their coordinates', () => {
    const draft = tapMap(
      addStop(EMPTY_DRAFT, JARDIN),
      { lat: 5.8, lon: -75.9 },
      true
    )
    expect(planInput(draft, HERE, 'en')).toMatchObject({
      origin: HERE,
      language: 'en',
      trip: {
        type: 'oneWay',
        stops: [
          { lat: 5.6, lon: -75.82 },
          { lat: 5.8, lon: -75.9 },
        ],
      },
    })
    expect(removeStop(draft, 'N1').stops).toHaveLength(1)
  })

  test('the first tap is the start when the phone has no location', () => {
    const first = tapMap(EMPTY_DRAFT, HERE, false)
    expect(first.origin).toEqual(HERE)
    expect(first.stops).toEqual([])
    expect(tapMap(first, JARDIN, false).stops).toHaveLength(1)
  })

  test('a tap moves the start of a loop', () => {
    const loop = tapMap({ ...EMPTY_DRAFT, trip: 'loop' }, JARDIN, true)
    expect(loop.origin).toMatchObject({ lat: 5.6 })
    expect(loop.stops).toEqual([])
  })

  test('ignores repeated stops and stops at the limit', () => {
    const twice = addStop(addStop(EMPTY_DRAFT, JARDIN), JARDIN)
    expect(twice.stops).toHaveLength(1)
    const full = Array.from({ length: 15 }, (_, index) => index).reduce(
      (draft, index) => tapMap(draft, { lat: index, lon: 0 }, true),
      EMPTY_DRAFT
    )
    expect(full.stops).toHaveLength(MAX_STOPS)
  })
})

describe('plan texts', () => {
  test('explain why there is no route', () => {
    const texts = es.plan.errors
    const text = (error: unknown, trip: 'oneWay' | 'loop' = 'oneWay') =>
      planErrorText(error, trip, texts)
    expect(text(new RouteNotFound({ reason: 'outsideArea' }))).toBe(
      texts.outsideArea
    )
    expect(text(new RouteNotFound({ reason: 'notConnected' }), 'loop')).toBe(
      texts.noLoop
    )
    expect(text(new RoutingLimitReached({ retryAfterS: 90 }))).toBe(
      texts.limit(2)
    )
    expect(text(new Error('boom'))).toBe(texts.failed)
  })

  test('only warn about what the route really has', () => {
    const clean = { unpavedM: 40, unknownM: 0, tollM: 0, highwayM: 0 }
    expect(planNotes(clean, es.plan.notes, km)).toEqual([])
    expect(
      planNotes({ ...clean, unpavedM: 12_000, tollM: 90 }, es.plan.notes, km)
    ).toEqual(['12 km de destapado', 'Pasa por peajes'])
  })

  test('name the route after where it goes', () => {
    const names = es.plan.names
    expect(planName(addStop(EMPTY_DRAFT, JARDIN), names, km)).toBe('A Jardín')
    expect(planName({ ...EMPTY_DRAFT, trip: 'loop' }, names, km)).toBe(
      'Circuito de 100 km'
    )
    expect(planName(EMPTY_DRAFT, names, km)).toBe('Ruta planeada')
  })
})

describe('a planned route', () => {
  const planned = {
    points: Array.from(
      { length: 30 },
      (_, index) => [6.24 - index * 0.001, -75.6, 1500 + index * 5] as const
    ),
    distanceM: 3200,
    durationS: 400,
    curves: { score: 20, bends: 4 },
    surface: { unpavedM: 100, unknownM: 0 },
    tollM: 0,
    highwayM: 0,
    steps: [
      {
        kind: 'left',
        point: 10,
        street: 'Calle 30',
        toward: null,
        exit: null,
      },
      { kind: 'arrive', point: 29, street: null, toward: null, exit: null },
    ],
  } as const

  test('is saved with its points and what the rider asked for', () => {
    const route = toNewRoute(planned, EMPTY_DRAFT, 'A Jardín')
    if (route === null) throw new Error('no route')
    expect(route).toMatchObject({ source: 'plan', loose: false })
    expect(route.gainM).toBeGreaterThan(100)
    const restored = shapeFromData(JSON.parse(JSON.stringify(routeData(route))))
    expect(restored.plan).toEqual(route.plan)
    expect(restored.plan).toMatchObject({
      durationS: 400,
      bends: 4,
      curves: 'curvy',
    })
  })

  test('keeps each turn measured along the route', () => {
    const route = toNewRoute(planned, EMPTY_DRAFT, 'A Jardín')
    if (route === null) throw new Error('no route')
    const restored = shapeFromData(JSON.parse(JSON.stringify(routeData(route))))
    expect(restored.steps).toMatchObject([
      { kind: 'left', street: 'Calle 30' },
      { kind: 'arrive' },
    ])
    expect(restored.steps?.[0]?.alongM).toBeCloseTo(1112, 0)
    expect(restored.steps?.[1]?.alongM).toBeCloseTo(route.distanceM, 0)
  })

  test('survives a turn that this version does not know', () => {
    const data = {
      points: [],
      elevation: [],
      loose: false,
      steps: [
        { kind: 'teleport', alongM: 5, street: null, toward: null, exit: null },
      ],
    }
    expect(shapeFromData(data).steps?.[0]?.kind).toBe('unknown')
  })

  test('is nothing when it goes nowhere', () => {
    const points = [[6.24, -75.6, null] as const]
    expect(toNewRoute({ ...planned, points }, EMPTY_DRAFT, 'x')).toBeNull()
  })
})
