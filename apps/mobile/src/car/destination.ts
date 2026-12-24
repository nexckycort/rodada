import type { LatLon } from '@rodada/core'

export type Destination = {
  readonly point: LatLon | null
  readonly query: string | null
  readonly avoid: { readonly tolls: boolean; readonly highways: boolean }
}

export const parseDestination = (uri: string): Destination | null => {
  const [, place = '', search = ''] = /^geo:([^?]*)\??(.*)$/.exec(uri) ?? []
  const params = search.split('&').map(toParam)
  const read = (key: string) =>
    params.find((param) => param.key === key)?.value ?? ''
  const query = read('q')
  const point = toPoint(place) ?? toPoint(query)
  if (point === null && query === '') return null
  const avoid = read('avoid')
  return {
    point,
    query: nameOf(query),
    avoid: { tolls: avoid.includes('t'), highways: avoid.includes('h') },
  }
}

const toParam = (param: string) => {
  const cut = param.indexOf('=')
  return {
    key: cut === -1 ? param : param.slice(0, cut),
    value: cut === -1 ? '' : decode(param.slice(cut + 1)),
  }
}

const decode = (text: string) => {
  const spaced = text.replaceAll('+', ' ')
  const valid = !/%(?![\da-f]{2})/i.test(spaced)
  return (valid ? decodeURIComponent(spaced) : spaced).trim()
}

const POINT = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/

const toPoint = (text: string): LatLon | null => {
  const [, lat, lon] = POINT.exec(text) ?? []
  const point = { lat: Number(lat), lon: Number(lon) }
  const valid =
    Math.abs(point.lat) <= 90 &&
    Math.abs(point.lon) <= 180 &&
    !(point.lat === 0 && point.lon === 0)
  return valid ? point : null
}

const nameOf = (query: string) => {
  if (query === '') return null
  if (!POINT.test(query)) return query
  return /\((.+)\)\s*$/.exec(query)?.[1] ?? null
}
