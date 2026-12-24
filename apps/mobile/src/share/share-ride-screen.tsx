import { useMutation } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { useRef } from 'react'
import { Alert, type HostInstance, View } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { Card } from '../components/ui/card'
import { CenteredMessage, ScrollScreen } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { SwitchRow } from '../components/ui/switch-row'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useRide } from '../rides/queries'
import { rideTitle } from '../rides/ride-title'
import { setHideEnds, usePreferences } from '../settings/preferences'
import type { RideDetail } from '../storage/rides'
import { createStyles } from '../theme/use-theme'
import { ShareCard } from './share-card'
import { shareRideGpx, shareRideImage } from './share-ride'
import { shareable } from './shareable'

export function ShareRideScreen() {
  const styles = useStyles()
  const params = useLocalSearchParams<{ id: string }>()
  const ride = useRide(params.id)
  if (ride.isPending)
    return (
      <View style={styles.skeleton}>
        <Skeleton height={480} rounded='lg' />
      </View>
    )
  if (!ride.data) return <CenteredMessage title={strings.common.notFound} />
  return <ShareRide ride={ride.data} />
}

function ShareRide({ ride }: { ride: RideDetail }) {
  const styles = useStyles()
  const card = useRef<HostInstance>(null)
  const title = rideTitle(ride)
  const hidden = usePreferences((state) => state.hideEnds)
  const shown = shareable(ride, hidden)
  const image = useMutation({
    mutationFn: () => shareRideImage(card, title),
    onError,
  })
  const gpx = useMutation({
    mutationFn: () => shareRideGpx(shown, title),
    onError,
  })
  return (
    <ScrollScreen edges='bottom'>
      <ShareCard ref={card} ride={shown} title={title} />
      <Card>
        <SwitchRow
          label={strings.rides.share.hideEnds}
          hint={strings.rides.share.hideEndsHint}
          value={hidden}
          onChange={(enabled) => void setHideEnds(enabled)}
        />
      </Card>
      <View style={styles.actions}>
        <Button
          size='lg'
          disabled={image.isPending}
          onPress={() => image.mutate()}
        >
          {image.isPending ? (
            <ButtonSpinner />
          ) : (
            <ButtonIcon
              name={{ ios: 'photo', android: 'image', web: 'image' }}
            />
          )}
          <ButtonText>{strings.rides.share.shareImage}</ButtonText>
        </Button>
        <Button
          size='lg'
          variant='secondary'
          disabled={gpx.isPending}
          onPress={() => gpx.mutate()}
        >
          {gpx.isPending ? (
            <ButtonSpinner />
          ) : (
            <ButtonIcon name={{ ios: 'map', android: 'route', web: 'route' }} />
          )}
          <ButtonText>{strings.rides.share.exportGpx}</ButtonText>
        </Button>
      </View>
    </ScrollScreen>
  )
}

const onError = () => Alert.alert(strings.rides.share.error)

const useStyles = createStyles((colors) => ({
  actions: { gap: space.sm },
  skeleton: { flex: 1, padding: space.lg, backgroundColor: colors.background },
}))
