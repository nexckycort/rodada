import { expect, test } from 'bun:test'
import { en, es } from '@rodada/i18n'
import { hoursText } from './clock'

const text = (from: string, to: string) =>
  hoursText([{ from, to }], es.picoYPlaca)

test('writes the hours the way people say them', () => {
  expect(text('05:00', '20:00')).toBe('de 5:00 a. m. a 8:00 p. m.')
  expect(text('12:30', '24:00')).toBe('de 12:30 p. m. a medianoche')
  expect(text('00:00', '24:00')).toBe('en todo el día')
})

test('joins several windows', () => {
  expect(
    hoursText(
      [
        { from: '07:00', to: '08:30' },
        { from: '17:30', to: '19:30' },
      ],
      en.picoYPlaca
    )
  ).toBe('from 7:00 a.m. to 8:30 a.m. and from 5:30 p.m. to 7:30 p.m.')
})
