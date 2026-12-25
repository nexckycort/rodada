import { useLocalSearchParams, useRouter } from 'expo-router'
import { Alert, Text, View } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { Card } from '../components/ui/card'
import { CenteredMessage, ScrollScreen } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { StatGrid, StatTile } from '../components/ui/stat-tile'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { boundsOf } from '../map/geo'
import { RideMap } from '../map/ride-map'
import { ElevationCard } from '../rides/summary/elevation-chart'
import { useFormat } from '../settings/use-format'
import { createStyles } from '../theme/use-theme'
import { PlanNotes, PlanTiles } from './plan-facts'
import { useFollowRoute, useRoute } from './queries'
import {
  DeleteRouteButton,
  OtherAppButton,
  RouteActions,
} from './route-actions'
import type { SavedRoute } from './route-row'

export function RouteScreen() {
  const params = useLocalSearchParams<{ id: string }>()
  const route = useRoute(params.id)
  if (route.isPending) return <RouteSkeleton />
  if (!route.data) return <CenteredMessage title={strings.common.notFound} />
  return <RouteDetail route={route.data} />
}

function RouteDetail({ route }: { route: SavedRoute }) {
  const styles = useStyles()
  return (
    <ScrollScreen edges='bottom'>
      <RideMap
        style={styles.map}
        androidView='texture'
        segments={NO_SEGMENTS}
        plan={route.points}
        bounds={boundsOf(route.points)}
      />
      <Text accessibilityRole='header' style={styles.name}>
        {route.name}
      </Text>
      {route.loose ? (
        <Text style={styles.hint}>{strings.routes.loose}</Text>
      ) : null}
      <RouteStats route={route} />
      <FollowButton routeId={route.id} />
      <OtherAppButton points={route.points} />
      {route.steps?.length ? (
        <Text style={styles.hint}>{strings.guidance.hint}</Text>
      ) : null}
      {route.elevation.length > 1 ? (
        <ElevationCard elevation={route.elevation} />
      ) : null}
      <RouteActions route={route} />
      <DeleteRouteButton routeId={route.id} />
    </ScrollScreen>
  )
}

function RouteStats({ route }: { route: SavedRoute }) {
  const format = useFormat()
  return (
    <Card>
      <StatGrid>
        <StatTile
          label={strings.routes.distance}
          value={format.distance(route.distanceM)}
        />
        {route.gainM === null ? null : (
          <StatTile
            label={strings.routes.climb}
            value={format.altitude(route.gainM)}
          />
        )}
        {route.lossM === null ? null : (
          <StatTile
            label={strings.routes.descent}
            value={format.altitude(route.lossM)}
          />
        )}
        {route.plan ? <PlanTiles plan={route.plan} /> : null}
      </StatGrid>
      {route.plan ? <PlanNotes plan={route.plan} /> : null}
    </Card>
  )
}

function FollowButton({ routeId }: { routeId: string }) {
  const styles = useStyles()
  const { dismissTo } = useRouter()
  const { mutate, isPending } = useFollowRoute()
  const onFollow = () =>
    mutate(routeId, {
      onSuccess: () => dismissTo('/record'),
      onError: () => Alert.alert(strings.routes.followError),
    })
  return (
    <View style={styles.follow}>
      <Button size='xl' disabled={isPending} onPress={onFollow}>
        {isPending ? (
          <ButtonSpinner />
        ) : (
          <ButtonIcon
            name={{
              ios: 'location.north.fill',
              android: 'navigation',
              web: 'navigation',
            }}
          />
        )}
        <ButtonText>{strings.routes.follow}</ButtonText>
      </Button>
      <Text style={styles.hint}>{strings.routes.followHint}</Text>
    </View>
  )
}

function RouteSkeleton() {
  return (
    <ScrollScreen edges='bottom'>
      <Skeleton height={MAP_HEIGHT} rounded='lg' />
      <Skeleton height={28} width='60%' />
      <Skeleton height={110} rounded='lg' />
      <Skeleton height={68} rounded='lg' />
    </ScrollScreen>
  )
}

const NO_SEGMENTS = [] as const

const MAP_HEIGHT = 260

const useStyles = createStyles((colors) => ({
  map: {
    height: MAP_HEIGHT,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
  },
  name: { ...font.title, color: colors.foreground },
  follow: { gap: space.sm },
  hint: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
}))
