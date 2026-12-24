import { router } from 'expo-router'
import { Alert, Linking, Platform, View } from 'react-native'
import { Button, ButtonIcon } from '../components/ui/button'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { ShareLocationButton } from '../live/share-location-button'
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

export function BackButton() {
  return (
    <Button
      size='icon'
      variant='secondary'
      accessibilityLabel={strings.common.back}
      onPress={() => router.back()}
    >
      <ButtonIcon
        name={{
          ios: 'chevron.left',
          android: 'arrow_back',
          web: 'arrow_back',
        }}
      />
    </Button>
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
