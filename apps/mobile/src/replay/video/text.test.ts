import { describe, expect, test } from 'bun:test'
import { fitText, plainText } from './text'

const measure = (text: string) => text.length * 10

describe('fitText', () => {
  test('leaves short text alone', () => {
    expect(fitText('La Calera', 200, measure)).toBe('La Calera')
  })
  test('cuts long text so it always fits', () => {
    const shown = fitText('Restaurante El Mirador de la Montaña', 120, measure)
    expect(shown).toBe('Restaurante…')
    expect(measure(shown)).toBeLessThanOrEqual(120)
  })
})

test('plainText drops emoji the video font cannot draw', () => {
  expect(plainText('Rodada a La Calera ☕🏍️')).toBe('Rodada a La Calera')
  expect(plainText('Ruta 45')).toBe('Ruta 45')
})
