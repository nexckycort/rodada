import { describe, expect, test } from 'bun:test'
import { PICO_Y_PLACA_RULES } from '@rodada/core'
import { newestRules } from './saved-rules'

const newer = {
  ...PICO_Y_PLACA_RULES,
  version: PICO_Y_PLACA_RULES.version + 1,
}

describe('newestRules', () => {
  test('uses the saved copy only when it is newer than the app', () => {
    expect(newestRules(PICO_Y_PLACA_RULES, JSON.stringify(newer))).toEqual(
      newer
    )
    expect(newestRules(newer, JSON.stringify(PICO_Y_PLACA_RULES)).version).toBe(
      newer.version
    )
  })

  test('falls back to the rules of the app', () => {
    expect(newestRules(PICO_Y_PLACA_RULES, null)).toBe(PICO_Y_PLACA_RULES)
    expect(newestRules(PICO_Y_PLACA_RULES, '{"version":')).toBe(
      PICO_Y_PLACA_RULES
    )
    expect(
      newestRules(
        PICO_Y_PLACA_RULES,
        JSON.stringify({ ...newer, cities: [{ id: 'medellin' }] })
      )
    ).toBe(PICO_Y_PLACA_RULES)
  })

  test('reads a mode this version does not know as unknown', () => {
    const cities = newer.cities.map((city) => ({ ...city, mode: 'lottery' }))
    const rules = newestRules(
      PICO_Y_PLACA_RULES,
      JSON.stringify({ ...newer, cities })
    )
    expect(rules.cities.every((city) => city.mode === 'unknown')).toBe(true)
  })
})
