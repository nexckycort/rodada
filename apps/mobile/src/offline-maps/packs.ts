import { OfflineManager } from '@maplibre/maplibre-react-native'
import { Schema } from 'effect'
import { randomUUID } from 'expo-crypto'
import * as Location from 'expo-location'
import { currentPosition } from '../map/current-position'
import { MAP_STYLES } from '../map/ride-map-props'
import { requestTrackingPermission } from '../recording/location'
import { AREA_RADIUS_KM, type AreaPack, boxAround, toAreas } from './areas'

const Metadata = Schema.Struct({
  areaId: Schema.String,
  name: Schema.String,
  createdAt: Schema.Number,
})

const readMetadata = Schema.decodeUnknownSync(Metadata)

const MIN_ZOOM = 5

const MAX_ZOOM = 14

const ignore = () => undefined

export const listAreas = async () => {
  const packs = await OfflineManager.getPacks()
  return toAreas(
    await Promise.all(
      packs.map(async (pack): Promise<AreaPack> => {
        const status = await pack.status()
        return {
          ...readMetadata(pack.metadata),
          state: status.state,
          completed: status.completedResourceCount,
          required: status.requiredResourceCount,
          bytes: status.completedResourceSize,
        }
      })
    )
  )
}

export const downloadHere = async () => {
  if (!(await requestTrackingPermission())) throw new Error('no-permission')
  const center = await currentPosition()
  const metadata = {
    areaId: randomUUID(),
    name: await placeName(center),
    createdAt: Date.now(),
  }
  await Promise.all(
    Object.values(MAP_STYLES).map((mapStyle) =>
      OfflineManager.createPack(
        {
          mapStyle,
          bounds: boxAround(center, AREA_RADIUS_KM),
          minZoom: MIN_ZOOM,
          maxZoom: MAX_ZOOM,
          metadata,
        },
        ignore,
        ignore
      )
    )
  )
}

export const resumeArea = async (areaId: string) => {
  await Promise.all((await packsOf(areaId)).map((pack) => pack.resume()))
}

export const deleteArea = async (areaId: string) => {
  await (
    await packsOf(areaId)
  ).reduce(
    (previous, pack) => previous.then(() => OfflineManager.deletePack(pack.id)),
    Promise.resolve()
  )
}

const packsOf = async (areaId: string) =>
  (await OfflineManager.getPacks()).filter(
    (pack) => pack.metadata.areaId === areaId
  )

const placeName = async (center: { lat: number; lon: number }) => {
  const [place] = await Location.reverseGeocodeAsync({
    latitude: center.lat,
    longitude: center.lon,
  }).catch(() => [])
  return (
    place?.city ??
    place?.subregion ??
    place?.region ??
    `${center.lat.toFixed(2)}, ${center.lon.toFixed(2)}`
  )
}
