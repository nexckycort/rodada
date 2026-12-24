import { describe, expect, test } from 'bun:test'
import { path, rideAlong } from '../../fixtures/routes.ts'
import type { GpsSample } from '../model.ts'
import { type FollowState, initialFollow, stepFollow } from './follow.ts'
import { type GuideCue, guideVoice, stepGuide } from './guide.ts'
import { routeLine } from './line.ts'
import { type GuidedRoute, navigationOf, type RouteStep } from './navigate.ts'

const step = (
  kind: RouteStep['kind'],
  alongM: number,
  street: string | null = null
): RouteStep => ({ kind, alongM, street, toward: null, exit: null })

const corners = path([0, 0], [0, 2000], [100, 2000], [100, 5000])

const route: GuidedRoute = {
  line: routeLine(corners, false),
  steps: [
    step('right', 2000, 'Calle 10'),
    step('left', 2100),
    step('arrive', 5100),
  ],
  durationS: 510,
}

const guide = (samples: readonly GpsSample[], guided = route) =>
  samples.reduce<{
    progress: FollowState
    voice: ReturnType<typeof guideVoice>
    cues: GuideCue[]
  }>(
    (run, sample) => {
      const progress = stepFollow(guided.line, run.progress, sample).state
      const next = stepGuide(
        run.voice,
        navigationOf(guided, progress),
        sample.speed ?? 0
      )
      return {
        progress,
        voice: next.voice,
        cues: next.cue ? [...run.cues, next.cue] : run.cues,
      }
    },
    {
      progress: initialFollow,
      voice: guideVoice(navigationOf(guided, initialFollow)),
      cues: [],
    }
  )

const said = (cues: readonly GuideCue[]) =>
  cues.map((cue) =>
    cue.type === 'maneuver' ? `${cue.maneuver.kind} ${cue.stage}` : cue.type
  )

const onRouteAt = (alongM: number): FollowState => ({
  ...initialFollow,
  phase: 'onRoute',
  alongM,
})

const warnedAt = (kmh: number) =>
  guide(rideAlong(corners, { kmh })).cues.flatMap((cue) =>
    cue.type === 'maneuver' && cue.stage === 'near'
      ? [cue.maneuver.distanceM]
      : []
  )[0] ?? 0

describe('navigationOf', () => {
  test('tells the next maneuver, the one right after and what is left', () => {
    const state = navigationOf(route, onRouteAt(1500))
    expect(state.phase).toBe('onRoute')
    expect(state.maneuver).toMatchObject({ kind: 'right', distanceM: 500 })
    expect(state.followedBy?.kind).toBe('left')
    expect(state.remainingM).toBeCloseTo(3600, 0)
    expect(state.remainingS).toBeCloseTo(360, 0)
  })

  test('moves on once the corner is reached and ends in the arrival', () => {
    expect(navigationOf(route, onRouteAt(1995)).maneuver?.kind).toBe('left')
    const last = navigationOf(route, onRouteAt(2200))
    expect(last.maneuver).toMatchObject({ kind: 'arrive', distanceM: 2900 })
    expect(last.followedBy).toBeNull()
  })

  test('points back to the route instead of inventing maneuvers', () => {
    const state = navigationOf(route, {
      ...onRouteAt(1500),
      phase: 'offRoute',
      heading: 350,
      back: { lat: 0, lon: 0, alongM: 1600, distanceM: 300, bearing: 20 },
    })
    expect(state.maneuver).toBeNull()
    expect(state.back).toMatchObject({ distanceM: 300, turn: 30 })
  })

  test('works without steps or a known duration', () => {
    const state = navigationOf(
      { ...route, steps: [], durationS: null },
      onRouteAt(100)
    )
    expect(state).toMatchObject({ maneuver: null, remainingS: null })
  })
})

describe('stepGuide', () => {
  test('announces each turn in order, without repeating', () => {
    const run = guide(rideAlong(corners, { kmh: 60 }))
    expect(said(run.cues)).toEqual([
      'joined',
      'right far',
      'right near',
      'right now',
      'left now',
      'arrived',
    ])
  })

  test('joins two turns in one sentence when they are close', () => {
    const run = guide(rideAlong(corners, { kmh: 60 }))
    const near = run.cues.find(
      (cue) => cue.type === 'maneuver' && cue.stage === 'near'
    )
    expect(near).toMatchObject({ followedBy: { kind: 'left' } })
  })

  test('speaks earlier when riding faster', () => {
    expect(warnedAt(90)).toBeGreaterThan(warnedAt(30) + 100)
  })

  test('stays quiet while waiting next to a corner with a jumpy GPS', () => {
    const samples = rideAlong(path([0, 0], [0, 1960]), { kmh: 40 })
    const arrived = guide(samples)
    const last = samples.at(-1)
    if (last === undefined) throw new Error('no samples')
    const waiting = Array.from({ length: 120 }, (_, index) => ({
      ...last,
      t: last.t + (index + 1) * 1000,
      lat: last.lat + (index % 2 === 0 ? 0.00012 : -0.00012),
      speed: 0,
      heading: null,
    }))
    const all = guide([...samples, ...waiting])
    expect(all.cues.length - arrived.cues.length).toBeLessThanOrEqual(1)
  })

  test('tells once that the rider left and then came back', () => {
    const away = rideAlong(
      path([0, 0], [0, 1000], [600, 1000], [600, 1600], [0, 1600], [0, 1900]),
      { kmh: 40 }
    )
    expect(said(guide(away).cues)).toEqual([
      'joined',
      'left',
      'returned',
      'right far',
      'right near',
    ])
  })
})
