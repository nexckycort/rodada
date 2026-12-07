import { describe, expect, test } from 'bun:test'
import { fileName } from './file-name'

describe('fileName', () => {
  test('slugifies accents and symbols', () => {
    expect(fileName('Rodada a La Calera ☕')).toBe('rodada-a-la-calera')
    expect(fileName('Mañana en Tepoztlán')).toBe('manana-en-tepoztlan')
  })
  test('falls back when nothing is left', () => {
    expect(fileName('!!!')).toBe('rodada')
  })
})
