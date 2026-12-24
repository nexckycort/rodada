import * as Location from 'expo-location'
import * as SMS from 'expo-sms'
import { strings } from '../i18n/strings'
import { currentPosition } from '../map/current-position'
import { useRecorder } from '../recording/recorder'
import { formatRideDate } from '../rides/ride-title'
import { useSosContacts } from './contacts'
import { mapsUrl } from './emergency'

export const alertContacts = async () => {
  if (!(await SMS.isAvailableAsync())) throw new Error('no-sms')
  const position = await bestPosition()
  await SMS.sendSMSAsync(
    useSosContacts.getState().contacts.map((contact) => contact.phone),
    position
      ? strings.sos.message(mapsUrl(position), formatRideDate(position.at))
      : strings.sos.messageWithoutPosition
  )
}

const bestPosition = async () => currentPosition(false).catch(lastPosition)

const lastPosition = async () => {
  const sample = useRecorder.getState().lastSample
  if (sample) return { lat: sample.lat, lon: sample.lon, at: sample.t }
  const last = await Location.getLastKnownPositionAsync().catch(() => null)
  if (last === null) return null
  return {
    lat: last.coords.latitude,
    lon: last.coords.longitude,
    at: last.timestamp,
  }
}
