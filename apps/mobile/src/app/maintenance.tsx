import { ScrollView, View } from 'react-native'
import { useActiveBike } from '../bike/queries'
import { CenteredMessage } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { MaintenanceScreen } from '../maintenance/maintenance-screen'
import { createStyles } from '../theme/use-theme'

export default function MaintenanceRoute() {
  const styles = useStyles()
  const bike = useActiveBike()
  if (bike.isPending)
    return (
      <View style={styles.content}>
        <Skeleton height={92} rounded='lg' />
        <Skeleton height={64} rounded='lg' />
      </View>
    )
  if (!bike.data) return <CenteredMessage title={strings.home.noBikeTitle} />
  return (
    <ScrollView
      contentInsetAdjustmentBehavior='automatic'
      contentContainerStyle={styles.content}
    >
      <MaintenanceScreen bike={bike.data} />
    </ScrollView>
  )
}

const useStyles = createStyles(() => ({
  content: {
    flexGrow: 1,
    padding: space.lg,
    gap: space.md,
    paddingBottom: space.xxl,
  },
}))
