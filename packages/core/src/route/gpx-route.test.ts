import { describe, expect, test } from 'bun:test'
import { routesFromGpx, routeToGpx } from './gpx-route.ts'

describe('routesFromGpx', () => {
  test('reads a track without times, self closing points and segments', () => {
    const [route] = routesFromGpx(`<gpx><trk><name>Alto &amp; bajo</name>
      <trkseg><trkpt lat="5" lon="-75"/><trkpt lon='-75.1' lat='5.1'><ele>2100</ele></trkpt></trkseg>
      <trkseg><trkpt lat="5.2" lon="-75.2"></trkpt></trkseg></trk></gpx>`)
    expect(route).toEqual({
      name: 'Alto & bajo',
      points: [
        { lat: 5, lon: -75, alt: null },
        { lat: 5.1, lon: -75.1, alt: 2100 },
        { lat: 5.2, lon: -75.2, alt: null },
      ],
    })
  })

  test('reads a route with the shape Garmin hides between its points', () => {
    const [route] = routesFromGpx(`<gpx><rte><name>Letras</name>
      <rtept lat="5" lon="-75"><ele>10</ele><name>Salida</name><extensions><gpxx:RoutePointExtension>
        <gpxx:rpt lat="5.01" lon="-75.01"/><gpxx:rpt lat="5.02" lon="-75.02"/>
      </gpxx:RoutePointExtension></extensions></rtept>
      <rtept lat="5.03" lon="-75.03"><name>Llegada</name></rtept></rte></gpx>`)
    expect(route?.name).toBe('Letras')
    expect(route?.points.map((point) => [point.lat, point.alt])).toEqual([
      [5, 10],
      [5.01, null],
      [5.02, null],
      [5.03, null],
    ])
  })

  test('prefers the track over its own summary and waypoints', () => {
    const routes =
      routesFromGpx(`<gpx><wpt lat="1" lon="1"/><wpt lat="2" lon="2"/>
      <rte><rtept lat="1" lon="1"/><rtept lat="2" lon="2"/></rte>
      <trk><trkseg><trkpt lat="1" lon="1"/><trkpt lat="1.5" lon="1.4"/><trkpt lat="2" lon="2"/></trkseg></trk></gpx>`)
    expect(routes.map((route) => route.points.length)).toEqual([3])
  })

  test('joins bare waypoints in order', () => {
    const [route] =
      routesFromGpx(`<gpx><metadata><name>Miradores</name></metadata>
      <wpt lat="5" lon="-75"><name>Uno</name></wpt><wpt lat="5.5" lon="-75.5"><name>Dos</name></wpt></gpx>`)
    expect(route?.name).toBe('Miradores')
    expect(route?.points).toHaveLength(2)
  })

  test('returns nothing without somewhere to go', () => {
    expect(routesFromGpx('no soy un gpx')).toEqual([])
    expect(routesFromGpx('<gpx><wpt lat="5" lon="-75"/></gpx>')).toEqual([])
    expect(
      routesFromGpx(
        '<gpx><wpt lat="95" lon="-75"/><wpt lat="5" lon="x"/></gpx>'
      )
    ).toEqual([])
  })

  test('reads back what it writes', () => {
    const route = {
      name: 'Vuelta a "Suesca" & más',
      points: [
        { lat: 5.1, lon: -73.8, alt: 2584.5 },
        { lat: 5.2, lon: -73.9, alt: null },
      ],
    }
    expect(routesFromGpx(routeToGpx(route))).toEqual([route])
  })
})
