import { toGpx } from '@rodada/core'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import type { RefObject } from 'react'
import type { HostInstance } from 'react-native'
import { captureRef } from 'react-native-view-shot'
import type { RideDetail } from '../storage/rides'
import { fileName } from './file-name'

export const shareRideImage = async (
  card: RefObject<HostInstance | null>,
  title: string
) => {
  const uri = await captureRef(card, {
    format: 'png',
    quality: 1,
    result: 'tmpfile',
  })
  await Sharing.shareAsync(uri, {
    mimeType: 'image/png',
    dialogTitle: title,
    UTI: 'public.png',
  })
}

export const shareRideGpx = async (ride: RideDetail, title: string) => {
  const file = new File(Paths.cache, `${fileName(title)}.gpx`)
  await file.write(
    toGpx({ name: title, samples: ride.samples, stops: ride.stops })
  )
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/gpx+xml',
    dialogTitle: title,
    UTI: 'com.topografix.gpx',
  })
}
