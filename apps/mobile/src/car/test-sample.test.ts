import { expect, test } from 'bun:test'
import { initialFollow, routeLine, stepFollow } from '@rodada/core'
import { testSample } from './test-sample'

const line = routeLine(
  [
    { lat: 5, lon: -75 },
    { lat: 5.01, lon: -75 },
    { lat: 5.01, lon: -74.99 },
  ],
  false
)

test('a test drive follows the route to the end', () => {
  const seconds = Math.ceil(line.lengthM / 15) + 3
  const progress = Array.from({ length: seconds }, (_, second) =>
    testSample(line, (second + 1) * 15, second * 1000)
  ).reduce(
    (state, sample) =>
      sample === null ? state : stepFollow(line, state, sample).state,
    initialFollow
  )
  expect(progress.phase).toBe('arrived')
})

test('it looks where the road goes', () => {
  expect(testSample(line, 100, 0)?.heading).toBeCloseTo(0)
  expect(testSample(line, line.lengthM - 100, 0)?.heading).toBeCloseTo(90, 0)
})
