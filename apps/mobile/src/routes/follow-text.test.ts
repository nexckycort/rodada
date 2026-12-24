import { describe, expect, test } from 'bun:test'
import { type FollowState, initialFollow, routeLine } from '@rodada/core'
import { es } from '@rodada/i18n'
import { followText } from './follow-text'

const line = routeLine(
  [
    { lat: 5, lon: -75 },
    { lat: 5.18, lon: -75 },
  ],
  false
)

const say = (progress: Partial<FollowState>, avgKmh = 0) =>
  followText(
    { line, progress: { ...initialFollow, ...progress } },
    avgKmh,
    (meters) => `${Math.round(meters / 1000)} km`,
    es.routes
  )

const back = { lat: 5, lon: -75, alongM: 0, distanceM: 3000, bearing: 350 }

describe('followText', () => {
  test('asks to start before the first position', () => {
    expect(say({})).toBe('Inicia la grabación para seguirla')
  })

  test('points to the route from outside', () => {
    expect(say({ back })).toBe('La ruta está a 3 km, hacia el norte')
    expect(say({ phase: 'offRoute', back: { ...back, bearing: 100 } })).toBe(
      'Te desviaste. La ruta está a 3 km, hacia el oriente'
    )
  })

  test('does not measure the way to a route it is already on', () => {
    expect(say({ back: { ...back, distanceM: 4 } })).toBe(
      'Estás en la ruta. Arranca y sigue la línea'
    )
  })

  test('only guesses the time with a real average speed', () => {
    expect(say({ phase: 'onRoute' }, 4)).toBe('Faltan 20 km')
    expect(say({ phase: 'onRoute' }, 40)).toBe('Faltan 20 km · unos 30 min')
  })

  test('says it plainly when going backwards or done', () => {
    expect(say({ phase: 'onRoute', wrongWay: true })).toBe(
      'Vas en sentido contrario'
    )
    expect(say({ phase: 'arrived' })).toBe('Llegaste al final de la ruta')
  })
})
