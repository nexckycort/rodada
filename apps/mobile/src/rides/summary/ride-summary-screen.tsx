import { analyzeLean } from '@rodada/core'
import { useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { ContinueRideCard } from '../../auto-ride/continue-card'
import { CenteredMessage } from '../../components/ui/screen'
import { Skeleton } from '../../components/ui/skeleton'
import { space } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import { SaveAsRouteButton } from '../../routes/save-as-route-button'
import type { RideDetail } from '../../storage/rides'
import { createStyles } from '../../theme/use-theme'
import { useRide } from '../queries'
import { CropNotice } from './crop-notice'
import { ElevationCard } from './elevation-chart'
import { FuelCard } from './fuel-card'
import { LeanCard } from './lean-card'
import { DeleteRideAction, RideActions, WatchRide } from './ride-actions'
import { RideHero } from './ride-hero'
import { RideStatsCard } from './ride-stats-card'
import { StopList } from './stop-list'

export function RideSummaryScreen() {
  const params = useLocalSearchParams<{ id: string }>()
  const ride = useRide(params.id)
  if (ride.isPending) return <SummarySkeleton />
  if (!ride.data) return <CenteredMessage title={strings.common.notFound} />
  return <RideSummary ride={ride.data} />
}

function RideSummary({ ride }: { ride: RideDetail }) {
  const lean = analyzeLean(ride.samples, { crop: ride.crop })
  return (
    <StopList
      ride={ride}
      header={
        <>
          <ContinueRideCard rideId={ride.id} />
          <RideHero ride={ride} />
          <WatchRide rideId={ride.id} />
          {ride.crop ? <CropNotice rideId={ride.id} /> : null}
          <ElevationCard elevation={ride.analysis.elevation} />
          <RideActions rideId={ride.id} />
          <SaveAsRouteButton ride={ride} />
          <RideStatsCard stats={ride.analysis.stats} />
          <LeanCard lean={lean} />
          <FuelCard
            distanceM={ride.analysis.stats.distanceM}
            bikeId={ride.bikeId}
          />
        </>
      }
      footer={<DeleteRideAction rideId={ride.id} />}
    />
  )
}

function SummarySkeleton() {
  const styles = useStyles()
  return (
    <View style={styles.skeleton}>
      <Skeleton height={385} rounded='lg' />
      <Skeleton height={56} rounded='lg' />
      <Skeleton height={120} rounded='lg' />
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  skeleton: {
    flex: 1,
    gap: space.lg,
    paddingHorizontal: space.xl,
    paddingVertical: space.lg,
    backgroundColor: colors.background,
  },
}))
