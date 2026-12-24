import type { Replay, Stop } from '@rodada/core'
import { useLocalSearchParams } from 'expo-router'
import { Text, useWindowDimensions, View } from 'react-native'
import { Card } from '../components/ui/card'
import { CenteredMessage, ScrollScreen } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { SwitchRow } from '../components/ui/switch-row'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useRide } from '../rides/queries'
import { formatRideDate, rideTitle } from '../rides/ride-title'
import { setHideEnds, usePreferences } from '../settings/preferences'
import type { RideDetail } from '../storage/rides'
import { createStyles } from '../theme/use-theme'
import { PlaybackProvider } from './playback-provider'
import { useReplay } from './queries'
import { ReplayControls } from './replay-controls'
import { ReplayMap } from './replay-map'
import { ReplayNumbers } from './replay-numbers'
import { StopToast } from './stop-toast'
import { VideoCard } from './video-card'

export function ReplayScreen() {
  const params = useLocalSearchParams<{ id: string }>()
  const ride = useRide(params.id)
  if (ride.isPending) return <ReplaySkeleton />
  if (!ride.data) return <CenteredMessage title={strings.common.notFound} />
  return <RideReplay ride={ride.data} />
}

function RideReplay({ ride }: { ride: RideDetail }) {
  const hidden = usePreferences((state) => state.hideEnds)
  const found = useReplay(ride, hidden)
  if (found.isPending) return <ReplaySkeleton />
  if (!found.data) return <CenteredMessage title={strings.common.loadError} />
  if (!found.data.replay && hidden) return <TooShortWithoutEnds />
  if (!found.data.replay)
    return <CenteredMessage title={strings.replay.tooShort} />
  return (
    <PlaybackProvider key={found.dataUpdatedAt} replay={found.data.replay}>
      <Player
        ride={ride}
        replay={found.data.replay}
        stops={found.data.stops}
        hidden={hidden}
      />
    </PlaybackProvider>
  )
}

function Player({
  ride,
  replay,
  stops,
  hidden,
}: {
  ride: RideDetail
  replay: Replay
  stops: readonly Stop[]
  hidden: boolean
}) {
  const styles = useStyles()
  const height = useMapHeight()
  return (
    <ScrollScreen edges='bottom'>
      <View>
        <ReplayMap stops={stops} height={height} />
        <StopToast stops={stops} />
      </View>
      <ReplayControls />
      <View style={styles.heading}>
        <Text accessibilityRole='header' style={styles.title}>
          {rideTitle(ride)}
        </Text>
        <Text style={styles.date}>{formatRideDate(ride.startedAt)}</Text>
      </View>
      <ReplayNumbers stats={ride.analysis.stats} />
      <VideoCard ride={ride} replay={replay} stops={stops} />
      <HideEndsCard hidden={hidden} />
    </ScrollScreen>
  )
}

function HideEndsCard({ hidden }: { hidden: boolean }) {
  return (
    <Card>
      <SwitchRow
        label={strings.replay.hideEnds}
        hint={strings.replay.hideEndsHint}
        value={hidden}
        onChange={(enabled) => void setHideEnds(enabled)}
      />
    </Card>
  )
}

function TooShortWithoutEnds() {
  return (
    <CenteredMessage
      title={strings.replay.tooShort}
      body={strings.replay.tooShortHidden}
    >
      <HideEndsCard hidden />
    </CenteredMessage>
  )
}

function ReplaySkeleton() {
  const height = useMapHeight()
  return (
    <ScrollScreen edges='bottom'>
      <Skeleton height={height} rounded='lg' />
      <Skeleton height={48} />
      <Skeleton height={56} />
      <Skeleton height={124} rounded='lg' />
    </ScrollScreen>
  )
}

const useMapHeight = () =>
  Math.max(260, Math.round(useWindowDimensions().height * 0.5))

const useStyles = createStyles((colors) => ({
  heading: { gap: 2 },
  title: { ...font.heading, color: colors.foreground },
  date: { ...font.label, color: colors.mutedForeground },
}))
