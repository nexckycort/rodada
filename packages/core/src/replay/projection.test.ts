import { describe, expect, test } from 'bun:test'
import {
  groundTransform,
  mercator,
  mercatorSpan,
  projectGround,
  zoomForSpan,
} from './projection.ts'

const center = { lat: 4.65, lon: -74.08 }
const viewport = { width: 720, height: 1280 }
const flat = { center, heading: 0, pitch: 0, acrossM: 720 }

const north = { lat: center.lat + 100 / 111_195, lon: center.lon }

describe('groundTransform', () => {
  test('puts the target in the middle, whatever the angle', () => {
    for (const camera of [flat, { ...flat, heading: 130, pitch: 52 }]) {
      const point = projectGround(
        groundTransform(camera, viewport),
        mercator(center)
      )
      expect(point?.x).toBeCloseTo(360)
      expect(point?.y).toBeCloseTo(640)
    }
  })

  test('draws to scale and turns the heading up', () => {
    const up = projectGround(groundTransform(flat, viewport), mercator(north))
    expect(up?.x).toBeCloseTo(360, 0)
    expect(up?.y).toBeCloseTo(540, 0)
    const east = projectGround(
      groundTransform({ ...flat, heading: 90 }, viewport),
      mercator(north)
    )
    expect(east?.x).toBeCloseTo(260, 0)
    expect(east?.y).toBeCloseTo(640, 0)
  })

  test('shrinks what is far and drops what is behind the camera', () => {
    const tilted = groundTransform({ ...flat, pitch: 52 }, viewport)
    const near = projectGround(tilted, mercator(north))
    expect(640 - (near?.y ?? 0)).toBeLessThan(
      100 * Math.cos((52 * Math.PI) / 180)
    )
    expect(
      projectGround(tilted, mercator({ ...center, lat: center.lat - 0.1 }))
    ).toBeNull()
  })
})

test('zoomForSpan matches a 512 px world at zoom 0', () => {
  expect(zoomForSpan(1, 512)).toBe(0)
  expect(zoomForSpan(0.5, 512)).toBe(1)
  expect(zoomForSpan(mercatorSpan(500, 4.65), 360)).toBeGreaterThan(15)
})
