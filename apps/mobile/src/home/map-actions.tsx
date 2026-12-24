import { useMutation } from '@tanstack/react-query'
import * as Location from 'expo-location'
import { Alert, Linking, Platform, Share, View } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { createStyles } from '../theme/use-theme'

const RECENT_MS = 2 * 60_000

const GPS_WAIT_MS = 15_000

export function MapActions() {
  const styles = useStyles()
  return (
    <View style={styles.row}>
      <ShareLocationButton />
      <NavigateButton />
    </View>
  )
}

function ShareLocationButton() {
  const { mutate, isPending } = useMutation({
    mutationFn: shareLocation,
    onError: () => Alert.alert(strings.rides.record.shareLocationError),
  })
  return (
    <Button
      size='icon'
      variant='secondary'
      disabled={isPending}
      accessibilityLabel={strings.rides.record.shareLocation}
      onPress={() => mutate()}
    >
      {isPending ? (
        <ButtonSpinner />
      ) : (
        <ButtonIcon
          name={{
            ios: 'location.circle',
            android: 'share_location',
            web: 'share_location',
          }}
        />
      )}
    </Button>
  )
}

const shareLocation = async () => {
  const position = await currentPosition()
  await Share.share({
    message: strings.rides.record.shareLocationText(
      `https://maps.google.com/?q=${position.lat.toFixed(6)},${position.lon.toFixed(6)}`
    ),
  })
}

const currentPosition = async () => {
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

function NavigateButton() {
  return (
    <Button
      size='sm'
      variant='secondary'
      accessibilityHint={strings.rides.record.navigateHint}
      onPress={() =>
        void Linking.openURL(
          Platform.OS === 'ios' ? 'maps://' : 'geo:0,0'
        ).catch(() => Alert.alert(strings.rides.record.navigateError))
      }
    >
      <ButtonIcon
        name={{
          ios: 'arrow.triangle.turn.up.right.diamond',
          android: 'directions',
          web: 'directions',
        }}
      />
      <ButtonText>{strings.rides.record.navigate}</ButtonText>
    </Button>
  )
}

const useStyles = createStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
}))
