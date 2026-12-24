import * as Location from 'expo-location'
import { useRecorder } from '../recording/recorder'

const RECENT_MS = 2 * 60_000

const GPS_WAIT_MS = 15_000

export const currentPosition = async (mayShowUserSettingsDialog = true) => {
  const sample = useRecorder.getState().lastSample
  if (sample && Date.now() - sample.t < RECENT_MS)
    return { lat: sample.lat, lon: sample.lon, at: sample.t }
  const { coords, timestamp } =
    (await Location.getLastKnownPositionAsync({ maxAge: RECENT_MS })) ??
    (await Promise.race([
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        mayShowUserSettingsDialog,
      }),
      noSignal(),
    ]))
  return { lat: coords.latitude, lon: coords.longitude, at: timestamp }
}

const noSignal = () =>
  new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('no-gps')), GPS_WAIT_MS)
  })
