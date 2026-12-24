import type { PlannedRoute } from '@rodada/contracts'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useSession } from '../auth/session'
import {
  KeyboardScrollView,
  useKeyboardCover,
} from '../components/ui/keyboard-scroll-view'
import { space } from '../components/ui/tokens'
import { RideMap } from '../map/ride-map'
import { createStyles } from '../theme/use-theme'
import { tapMap } from './plan-draft'
import { AvoidOption, CurvesOption, TripOption } from './plan-options'
import { PlanProvider, usePlan } from './plan-provider'
import { AccountNeeded, PlanFooter, PlannedCard } from './plan-result'

export function PlanScreen() {
  return (
    <PlanProvider>
      <PlanSteps />
    </PlanProvider>
  )
}

function PlanSteps() {
  const styles = useStyles()
  const { route } = usePlan()
  return (
    <View style={styles.screen}>
      <PlanMap />
      {route === null ? <Options /> : <Result route={route} />}
    </View>
  )
}

function Options() {
  const styles = useStyles()
  const signedOut = useSession((state) => state.status === 'signedOut')
  const typing = useKeyboardCover() > 0
  return (
    <>
      <KeyboardScrollView
        style={styles.options}
        contentContainerStyle={styles.content}
      >
        {signedOut ? <AccountNeeded /> : null}
        <TripOption />
        <CurvesOption />
        <AvoidOption />
      </KeyboardScrollView>
      {signedOut || typing ? null : <PlanFooter />}
    </>
  )
}

function Result({ route }: { route: PlannedRoute }) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={styles.options}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + space.xxl },
      ]}
    >
      <PlannedCard route={route} />
    </ScrollView>
  )
}

function PlanMap() {
  const styles = useStyles()
  const { draft, here, route, focus, change } = usePlan()
  const stops = draft.trip === 'loop' ? [] : draft.stops
  const typing = useKeyboardCover() > 0
  return (
    <RideMap
      style={[styles.map, typing && styles.hidden]}
      segments={NO_SEGMENTS}
      plan={(route?.points ?? []).map(([lat, lon]) => ({ lat, lon }))}
      stops={stops.map((stop, index) => ({
        id: stop.id,
        lat: stop.lat,
        lon: stop.lon,
        kind: null,
        order: index + 1,
      }))}
      livePosition={draft.origin ?? here}
      bounds={focus}
      onPress={(point) => {
        if (route === null) change(tapMap(draft, point, here !== null))
      }}
    />
  )
}

const NO_SEGMENTS = [] as const

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  map: { height: '38%' },
  hidden: { display: 'none' },
  options: { flex: 1 },
  content: { gap: space.xl, padding: space.xl },
}))
