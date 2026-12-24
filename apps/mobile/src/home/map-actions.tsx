import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'
import { Alert, Linking, Platform, Share, View } from 'react-native'
import { Button, ButtonIcon, ButtonSpinner } from '../components/ui/button'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { currentPosition } from '../map/current-position'
import { mapsUrl } from '../sos/emergency'
import { createStyles } from '../theme/use-theme'

export function MapActions() {
  const styles = useStyles()
  return (
    <View style={styles.row}>
      <SosButton />
      <ShareLocationButton />
      <NavigateButton />
    </View>
  )
}

function SosButton() {
  return (
    <Button
      size='icon'
      variant='destructive'
      accessibilityLabel={strings.sos.open}
      onPress={() => router.push('/sos')}
    >
      <ButtonIcon name={{ ios: 'sos', android: 'sos', web: 'sos' }} />
    </Button>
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
  await Share.share({
    message: strings.rides.record.shareLocationText(
      mapsUrl(await currentPosition())
    ),
  })
}

function NavigateButton() {
  return (
    <Button
      size='icon'
      variant='secondary'
      accessibilityLabel={strings.rides.record.navigate}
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
    </Button>
  )
}

const useStyles = createStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
}))
