import { expect, test } from 'bun:test'
import { carDistance } from './distance'

test('rounds like the phone does', () => {
  expect(carDistance(43, 'metric')).toEqual({ value: 40, unit: 'm' })
  expect(carDistance(438, 'metric')).toEqual({ value: 450, unit: 'm' })
  expect(carDistance(980, 'metric')).toEqual({ value: 1, unit: 'km' })
  expect(carDistance(12_340, 'metric')).toEqual({ value: 12.3, unit: 'km' })
})

test('uses feet and miles', () => {
  expect(carDistance(100, 'imperial')).toEqual({ value: 350, unit: 'ft' })
  expect(carDistance(1609, 'imperial')).toEqual({ value: 1, unit: 'mi' })
})
