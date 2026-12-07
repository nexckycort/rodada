import { Stack, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { CenteredMessage } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { BikeForm } from './bike-form'
import { useBikes } from './queries'

export function BikeEditorScreen() {
  const styles = useStyles()
  const params = useLocalSearchParams<{ id: string }>()
  const bikes = useBikes()
  if (params.id === 'new')
    return (
      <>
        <Stack.Screen options={{ title: strings.bike.create }} />
        <BikeForm bike={null} />
      </>
    )
  if (bikes.isPending)
    return (
      <View style={styles.skeleton}>
        <Skeleton height={48} />
        <Skeleton height={48} />
        <Skeleton height={48} />
      </View>
    )
  const bike = bikes.data?.find((candidate) => candidate.id === params.id)
  if (!bike) return <CenteredMessage title={strings.common.notFound} />
  return <BikeForm key={bike.id} bike={bike} />
}

const useStyles = createStyles((colors) => ({
  skeleton: {
    flex: 1,
    gap: space.lg,
    padding: space.lg,
    backgroundColor: colors.background,
  },
}))
