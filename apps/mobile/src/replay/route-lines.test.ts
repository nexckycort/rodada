import { expect, test } from 'bun:test'
import { routeLines } from './route-lines'

const at = (lon: number, gap = false) => ({ lat: 0, lon, gap })

const linesOf = (
  points: Parameters<typeof routeLines>[0],
  gap: boolean
): unknown[] =>
  routeLines(points, gap).features.map((feature) =>
    feature.geometry.type === 'LineString'
      ? feature.geometry.coordinates.map(([lon]) => lon)
      : null
  )

test('routeLines splits the route where the signal was lost, without holes', () => {
  const points = [at(0), at(1), at(2, true), at(3, true), at(4), at(5)]
  expect(linesOf(points, false)).toEqual([
    [0, 1],
    [3, 4, 5],
  ])
  expect(linesOf(points, true)).toEqual([[1, 2, 3]])
})

test('routeLines has no lines before the bike moves', () => {
  expect(linesOf([at(0)], false)).toEqual([])
  expect(linesOf([], true)).toEqual([])
})
