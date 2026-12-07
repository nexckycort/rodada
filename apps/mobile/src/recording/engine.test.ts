import { describe, expect, test } from 'bun:test'
import type { GpsSample } from '@rodada/core'
import { ingest, isGpsLost, phaseOf, replay, startEngine } from './engine'

const START = 1_700_000_000_000

const sample = (second: number, metersEast: number): GpsSample => ({
  t: START + second * 1000,
  lat: 4.6,
  lon: -74.08 + metersEast / 111_000,
  alt: 2600,
  accuracy: 5,
  speed: null,
  heading: null,
})

const ride = [
  ...Array.from({ length: 60 }, (_, i) => sample(i, i * 10)),
  ...Array.from({ length: 120 }, (_, i) => sample(60 + i, 600)),
  ...Array.from({ length: 30 }, (_, i) => sample(180 + i, 600 + i * 10)),
]

const notPaused = () => false

describe('engine', () => {
  test('auto-pauses at a stop and resumes when riding again', () => {
    const atStop = ingest(startEngine(START), ride.slice(0, 150), notPaused)
    expect(phaseOf(atStop, false)).toBe('autoPaused')
    const back = ingest(atStop, ride.slice(150), notPaused)
    expect(phaseOf(back, false)).toBe('moving')
  })

  test('replay after a crash rebuilds the same state as live ingestion', () => {
    const live = ingest(startEngine(START), ride, notPaused)
    const recovered = replay(START, ride, [])
    expect(recovered.live).toEqual(live.live)
    expect(recovered.track).toEqual(live.track)
  })

  test('samples already seen are ignored', () => {
    const once = ingest(startEngine(START), ride, notPaused)
    expect(ingest(once, ride.slice(10, 20), notPaused)).toBe(once)
  })

  test('a manual pause wins over the auto-pause and keeps distance still', () => {
    const paused = replay(START, ride, [
      { from: START + 180_000, to: START + 300_000 },
    ])
    const unpaused = replay(START, ride, [])
    expect(paused.live.distanceM).toBeLessThan(unpaused.live.distanceM)
    expect(phaseOf(paused, true)).toBe('paused')
  })

  test('the live track drops points closer than a few meters', () => {
    const engine = ingest(startEngine(START), ride, notPaused)
    expect(engine.track.length).toBeLessThan(ride.length)
    expect(engine.track.length).toBeGreaterThan(50)
  })

  test('GPS is lost after 20 s without samples', () => {
    expect(isGpsLost(0, 20_000)).toBe(false)
    expect(isGpsLost(0, 20_001)).toBe(true)
  })
})
