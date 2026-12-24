import { useMutation } from '@tanstack/react-query'
import { Alert, Linking, Platform, Share, View } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { currentPosition } from '../map/current-position'
import { createStyles } from '../theme/use-theme'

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
