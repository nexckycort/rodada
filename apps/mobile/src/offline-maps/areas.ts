import type { LatLon } from '@rodada/core'

export const AREA_RADIUS_KM = 40

const KM_PER_DEGREE = 111.32

export type AreaPack = {
  readonly areaId: string
  readonly name: string
  readonly createdAt: number
  readonly state: 'inactive' | 'active' | 'complete'
  readonly completed: number
  readonly required: number
  readonly bytes: number
}

export type MapArea = {
  readonly id: string
  readonly name: string
  readonly status: 'downloading' | 'paused' | 'ready'
  readonly progress: number
  readonly bytes: number
}

export const boxAround = (
  center: LatLon,
  radiusKm: number
): [west: number, south: number, east: number, north: number] => {
  const lat = radiusKm / KM_PER_DEGREE
  const lon = lat / Math.cos((center.lat * Math.PI) / 180)
  return [
    center.lon - lon,
    center.lat - lat,
    center.lon + lon,
    center.lat + lat,
  ]
}

export const toAreas = (packs: readonly AreaPack[]): readonly MapArea[] =>
  [...new Set(packs.map((pack) => pack.areaId))]
    .map((id) => packs.filter((pack) => pack.areaId === id))
    .sort((a, b) => (b[0]?.createdAt ?? 0) - (a[0]?.createdAt ?? 0))
    .map((group) => ({
      id: group[0]?.areaId ?? '',
      name: group[0]?.name ?? '',
      status: areaStatus(group),
      progress:
        group.reduce(
          (sum, pack) =>
            sum +
            (pack.required === 0
              ? 0
              : Math.min(1, pack.completed / pack.required)),
          0
        ) / group.length,
      bytes: Math.max(...group.map((pack) => pack.bytes)),
    }))

const areaStatus = (group: readonly AreaPack[]): MapArea['status'] => {
  if (group.every((pack) => pack.state === 'complete')) return 'ready'
  return group.some((pack) => pack.state === 'active')
    ? 'downloading'
    : 'paused'
}
