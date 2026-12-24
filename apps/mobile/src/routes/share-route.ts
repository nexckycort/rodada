import { hideEnds, routeToGpx } from '@rodada/core'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { fileName } from '../share/file-name'
import { HIDDEN_RADIUS_M } from '../share/shareable'
import type { SavedRoute } from './route-row'

export const shareRoute = async (route: SavedRoute, hidden: boolean) => {
  const file = new File(Paths.cache, `${fileName(route.name)}.gpx`)
  await file.write(
    routeToGpx({
      name: route.name,
      points: hidden ? hideEnds(route.points, HIDDEN_RADIUS_M) : route.points,
    })
  )
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/gpx+xml',
    dialogTitle: route.name,
    UTI: 'com.topografix.gpx',
  })
}
