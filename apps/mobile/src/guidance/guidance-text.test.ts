import { describe, expect, test } from 'bun:test'
import type { GuideCue, RouteStep } from '@rodada/core'
import { en, es } from '@rodada/i18n'
import { cueText, spokenDistance, wayBackText } from './guidance-text'

const step = (changes: Partial<RouteStep> = {}): RouteStep => ({
  kind: 'left',
  alongM: 0,
  street: null,
  toward: null,
  exit: null,
  ...changes,
})

const turn = (
  stage: 'far' | 'near' | 'now',
  changes: Partial<RouteStep>,
  followedBy: RouteStep | null = null
): GuideCue => ({
  type: 'maneuver',
  stage,
  maneuver: { ...step(changes), distanceM: 300 },
  followedBy,
})

const words = (meters: number) =>
  spokenDistance(meters, 'es-CO', 'metric', es.guidance.spoken)

const say = (cue: GuideCue) => cueText(cue, words, es.guidance)

const inFeet = (meters: number) =>
  spokenDistance(meters, 'en-US', 'imperial', en.guidance.spoken)

const back = { lat: 0, lon: 0, alongM: 0, distanceM: 300, bearing: 90 }

const backText = (turnDeg: number | null) =>
  wayBackText({ ...back, turn: turnDeg }, words, es)

describe('cueText', () => {
  test('says how far, what to do and where', () => {
    expect(say(turn('near', { street: 'Calle 30' }))).toBe(
      'En 300 metros, gira a la izquierda por Calle 30'
    )
    expect(say(turn('far', { kind: 'keepRight', toward: 'Las Palmas' }))).toBe(
      'En 300 metros, mantente a la derecha hacia Las Palmas'
    )
  })

  test('drops the distance at the corner and joins the next turn', () => {
    expect(say(turn('now', {}, step({ kind: 'right' })))).toBe(
      'Gira a la izquierda, y luego gira a la derecha'
    )
  })

  test('counts the exits of a roundabout and never names a street for a stop', () => {
    expect(say(turn('near', { kind: 'roundabout', exit: 2 }))).toBe(
      'En 300 metros, en la rotonda, toma la salida 2'
    )
    expect(say(turn('near', { kind: 'via', street: 'Calle 30' }))).toBe(
      'En 300 metros, llegas a tu parada'
    )
  })

  test('tells what happened with the route', () => {
    expect(say({ type: 'left' })).toBe('Te desviaste de la ruta')
    expect(cueText({ type: 'arrived' }, words, en.guidance)).toBe(
      'You reached the end of the route'
    )
  })
})

describe('spokenDistance', () => {
  test('uses round numbers a rider can picture', () => {
    expect([4, 87, 312, 960, 1000, 1540, 3010].map(words)).toEqual([
      '10 metros',
      '90 metros',
      '300 metros',
      '950 metros',
      '1 kilómetro',
      '1,5 kilómetros',
      '3 kilómetros',
    ])
  })

  test('speaks in feet and miles', () => {
    expect([100, 800, 1609].map(inFeet)).toEqual([
      '350 feet',
      '0.5 miles',
      '1 mile',
    ])
  })
})

describe('wayBackText', () => {
  test('says which side the route is on, or the compass when standing still', () => {
    expect(backText(350)).toBe('La ruta está a 300 metros, adelante')
    expect(backText(80)).toBe('La ruta está a 300 metros, a tu derecha')
    expect(backText(270)).toBe('La ruta está a 300 metros, a tu izquierda')
    expect(backText(null)).toBe('La ruta está a 300 metros, hacia el oriente')
  })
})
