import type { LatLon } from '@rodada/core'
import * as Location from 'expo-location'
import { useRecorder } from '../recording/recorder'

const RECENT_MS = 2 * 60_000

const GPS_WAIT_MS = 15_000

export const currentPosition = async (): Promise<LatLon> => {
  const sample = useRecorder.getState().lastSample
  if (sample) return { lat: sample.lat, lon: sample.lon }
  const { coords } =
    (await Location.getLastKnownPositionAsync({ maxAge: RECENT_MS })) ??
    (await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      noSignal(),
    ]))
  return { lat: coords.latitude, lon: coords.longitude }
}

const noSignal = () =>
  new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('no-gps')), GPS_WAIT_MS)
  })
