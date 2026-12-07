import { Stack, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { useActiveBike } from '../bike/queries'
import { CenteredMessage } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { space } from '../components/ui/tokens'
import { defaultFuelUnit } from '../i18n/format'
import { region, strings } from '../i18n/strings'
import { useRide } from '../rides/queries'
import { createStyles } from '../theme/use-theme'
import { StopForm } from './stop-form'
import { stopLabel } from './stop-kind'

export function StopEditorScreen() {
  const styles = useStyles()
  const params = useLocalSearchParams<{ id: string; stopId: string }>()
  const ride = useRide(params.id)
  const activeBike = useActiveBike()
  if (ride.isPending || activeBike.isPending)
    return (
      <View style={styles.skeleton}>
        <Skeleton height={44} />
        <Skeleton height={48} />
        <Skeleton height={96} />
        <Skeleton height={48} />
      </View>
    )
  const stop = ride.data?.stops.find(
    (candidate) => candidate.id === params.stopId
  )
  if (!stop) return <CenteredMessage title={strings.common.notFound} />
  return (
    <>
      <Stack.Screen
        options={{ title: stop.placeName ?? stopLabel(stop.kind) }}
      />
      <StopForm
        key={stop.id}
        initialStop={stop}
        initialFuelUnit={activeBike.data?.fuelUnit ?? defaultFuelUnit(region)}
      />
    </>
  )
}

const useStyles = createStyles((colors) => ({
  skeleton: {
    flex: 1,
    gap: space.lg,
    padding: space.lg,
    backgroundColor: colors.background,
  },
}))
