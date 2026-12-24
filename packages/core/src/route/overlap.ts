import type { LatLon } from '../model.ts'
import { pointAt, routeLine } from './line.ts'

const STEP_M = 25
const CELL_M = 40
const NOT_YET_REPEATED_M = 400
const M_PER_DEGREE = 111_195

export const repeatedShare = (points: readonly LatLon[]) => {
  const line = routeLine(points, false)
  const firstSeenM = new Map<string, number>()
  const steps = Math.floor(line.lengthM / STEP_M)
  if (steps === 0) return 0
  const repeated = Array.from({ length: steps }, (_, index) => {
    const alongM = index * STEP_M
    const point = pointAt(line, alongM)
    if (point === null) return false
    const cell = cellOf(point)
    const again = NEIGHBORS.some(([dx, dy]) => {
      const seen = firstSeenM.get(keyOf(cell.x + dx, cell.y + dy))
      return seen !== undefined && alongM - seen > NOT_YET_REPEATED_M
    })
    const key = keyOf(cell.x, cell.y)
    if (!firstSeenM.has(key)) firstSeenM.set(key, alongM)
    return again
  }).filter(Boolean).length
  return repeated / steps
}

const NEIGHBORS = [-1, 0, 1].flatMap((dx) =>
  [-1, 0, 1].map((dy) => [dx, dy] as const)
)

const cellOf = (point: LatLon) => ({
  x: Math.round(
    (point.lon * M_PER_DEGREE * Math.cos((point.lat * Math.PI) / 180)) / CELL_M
  ),
  y: Math.round((point.lat * M_PER_DEGREE) / CELL_M),
})

const keyOf = (x: number, y: number) => `${x},${y}`
