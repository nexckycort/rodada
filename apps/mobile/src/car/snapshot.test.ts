import { describe, expect, test } from 'bun:test'
import {
  initialFollow,
  type NavigationState,
  routeLine,
  type RouteStep,
} from '@rodada/core'
import { es } from '@rodada/i18n'
import { type CarInput, carSnapshot } from './snapshot'

const NOW = 1_700_000_040_000

const texts = { strings: es, locale: 'es-CO', units: 'metric' } as const

const recorder: CarInput['recorder'] = {
  ready: true,
  status: 'recording',
  phase: 'moving',
  gpsLost: false,
  live: {
    distanceM: 12_300,
    elapsedS: 754,
    movingS: 700,
    currentKmh: 61.6,
    maxKmh: 80,
    avgMovingKmh: 50,
  },
  lastSample: {
    t: NOW,
    lat: 5,
    lon: -75,
    alt: null,
    accuracy: 5,
    speed: 17,
    heading: 90,
  },
}

const left: RouteStep = {
  kind: 'left',
  alongM: 1200,
  street: 'Calle 10',
  toward: null,
  exit: null,
}

const navigation: NavigationState = {
  phase: 'onRoute',
  alongM: 1000,
  maneuver: { ...left, distanceM: 200 },
  followedBy: { ...left, kind: 'roundabout', street: null, exit: 2 },
  remainingM: 20_000,
  remainingS: 1210,
  back: null,
}

const session: NonNullable<CarInput['session']> = {
  line: routeLine(
    [
      { lat: 5, lon: -75 },
      { lat: 5.18, lon: -75 },
    ],
    false
  ),
  progress: initialFollow,
  route: {
    id: 'r',
    name: 'Al páramo',
    source: 'plan',
    createdAt: 0,
    points: [],
    elevation: [],
    distanceM: 20_000,
    gainM: null,
    lossM: null,
    loose: false,
  },
}

const NO_GUIDANCE: CarInput['guidance'] = {
  navigation: null,
  arrivesAt: null,
  recalculation: 'idle',
}

const snapshot = (change: Partial<CarInput>) =>
  carSnapshot(
    {
      recorder,
      guidance: NO_GUIDANCE,
      session: null,
      testing: false,
      now: NOW,
      ...change,
    },
    texts
  )

describe('carSnapshot', () => {
  test('waits for the recorder before offering anything', () => {
    expect(
      snapshot({ recorder: { ...recorder, ready: false } }).view.status
    ).toBe('loading')
  })

  test('shows the ride while recording and hides it when idle', () => {
    expect(snapshot({}).stats.map((stat) => stat.value)).toEqual([
      '62 km/h',
      '12:34',
      '12,3 km',
    ])
    const idle = snapshot({ recorder: { ...recorder, status: 'idle' } })
    expect(idle.stats).toEqual([])
    expect(idle.position).toBeNull()
  })

  test('shows no speed while the signal is lost', () => {
    const lost = snapshot({ recorder: { ...recorder, gpsLost: true } })
    expect(lost.stats[0]?.value).toBe('—')
  })

  test('only a manual pause counts as paused', () => {
    expect(
      snapshot({ recorder: { ...recorder, phase: 'autoPaused' } }).view.status
    ).toBe('recording')
    const paused = snapshot({ recorder: { ...recorder, phase: 'paused' } })
    expect(paused.view.status).toBe('paused')
    expect(paused.stats[0]).toEqual({ label: 'Rodada', value: 'En pausa' })
  })

  test('tells the next turn, the one after and the arrival', () => {
    const { trip } = snapshot({
      session,
      guidance: { ...NO_GUIDANCE, navigation, arrivesAt: NOW + 1_210_000 },
    }).view
    expect(trip?.turn).toMatchObject({
      step: { cue: 'Gira a la izquierda', road: 'Calle 10' },
      distance: { value: 200, unit: 'm' },
      next: { cue: 'En la rotonda, toma la salida 2', exit: 2 },
      close: true,
    })
    expect(trip?.remainingS).toBe(1260)
    expect((trip?.arrivesAt ?? 1) % 60_000).toBe(0)
  })

  test('explains the way back while it looks for another route', () => {
    const { view } = snapshot({
      session,
      guidance: {
        navigation: {
          ...navigation,
          phase: 'offRoute',
          maneuver: null,
          back: {
            lat: 5,
            lon: -75,
            alongM: 0,
            distanceM: 300,
            bearing: 90,
            turn: 90,
          },
        },
        arrivesAt: null,
        recalculation: 'asking',
      },
    })
    expect(view.message).toEqual({
      title: 'La ruta está a 300 m, a tu derecha',
      text: 'Buscando otra ruta…',
    })
    expect(view.trip).toMatchObject({ searching: true, turn: null })
  })

  test('does not repeat an old turn without GPS', () => {
    const { view } = snapshot({
      session,
      recorder: { ...recorder, gpsLost: true },
      guidance: { ...NO_GUIDANCE, navigation },
    })
    expect(view.trip?.turn).toBeNull()
    expect(view.message?.title).toBe('Buscando señal GPS…')
  })

  test('ends the trip on arrival', () => {
    const { view } = snapshot({
      session: { ...session, progress: { ...initialFollow, phase: 'arrived' } },
      guidance: {
        ...NO_GUIDANCE,
        navigation: { ...navigation, phase: 'arrived', maneuver: null },
      },
    })
    expect(view.trip).toBeNull()
    expect(view.message?.title).toBe('Llegaste al final de la ruta')
  })
})
