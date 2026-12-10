import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { Card, CardTitle } from '../components/ui/card'
import { CenteredMessage, ScrollScreen } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useRide } from '../rides/queries'
import { createStyles } from '../theme/use-theme'
import { PhotoStrip } from './photo-strip'

export function StopPhotosScreen() {
  const styles = useStyles()
  const params = useLocalSearchParams<{ id: string; stopId: string }>()
  const ride = useRide(params.id)
  if (ride.isPending)
    return (
      <View style={styles.loading}>
        <Skeleton height={160} rounded='lg' />
      </View>
    )
  const stop = ride.data?.stops.find((entry) => entry.id === params.stopId)
  if (!stop) return <CenteredMessage title={strings.common.notFound} />
  return (
    <ScrollScreen edges='bottom'>
      <Card>
        <CardTitle>{strings.stops.photos}</CardTitle>
        <PhotoStrip stop={stop} />
      </Card>
    </ScrollScreen>
  )
}

const useStyles = createStyles((colors) => ({
  loading: { flex: 1, padding: space.lg, backgroundColor: colors.background },
}))
