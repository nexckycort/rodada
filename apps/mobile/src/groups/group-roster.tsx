import { FlatList, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { SectionHeader } from '../components/ui/section'
import { Skeleton } from '../components/ui/skeleton'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { RideMap } from '../map/ride-map'
import { createStyles } from '../theme/use-theme'
import { GroupDetails } from './group-details'
import { GroupExits } from './group-exits'
import { useGroup } from './group-store'
import { InviteCard } from './invite-card'
import { NoticesCard } from './notices-card'
import type { Membership } from './plan'
import { RiderRow } from './rider-row'
import { groupBounds, type RosterRow } from './roster'
import { SharingCard } from './sharing-card'
import { toMapRiders, useMeetingStops } from './use-group-riders'
import { useRoster } from './use-roster'

export function GroupRoster({ group }: { group: Membership }) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const rows = useRoster()
  const loaded = useGroup((state) => state.members.length > 0)
  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + space.xxl },
      ]}
      data={rows}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={
        <View style={styles.header}>
          <GroupDetails group={group} />
          <GroupMap rows={rows} />
          <SharingCard sharing={group.sharing} />
          <NoticesCard />
          <InviteCard name={group.name} code={group.code} url={group.url} />
          <RidersHeader />
        </View>
      }
      ListEmptyComponent={loaded ? <Alone /> : <RosterSkeleton />}
      ListFooterComponent={<GroupExits />}
    />
  )
}

const keyExtractor = (row: RosterRow) => row.id

const renderItem = ({ item }: { item: RosterRow }) => <RiderRow row={item} />

function GroupMap({ rows }: { rows: readonly RosterRow[] }) {
  const styles = useStyles()
  const riders = toMapRiders(rows)
  const stops = useMeetingStops()
  const bounds = groupBounds([...riders, ...stops])
  if (bounds === null) return null
  return (
    <RideMap
      androidView='texture'
      segments={NO_SEGMENTS}
      riders={riders}
      stops={stops}
      bounds={bounds}
      style={styles.map}
    />
  )
}

const NO_SEGMENTS: [] = []

function RidersHeader() {
  const styles = useStyles()
  const count = useGroup((state) => state.members.length)
  const waiting = useGroup((state) => state.waiting)
  return (
    <View>
      <SectionHeader
        title={
          count === 0 ? strings.groups.button : strings.groups.riders(count)
        }
      />
      {waiting ? (
        <Text accessibilityLiveRegion='polite' style={styles.waiting}>
          {strings.groups.updateWaiting}
        </Text>
      ) : null}
    </View>
  )
}

function Alone() {
  const styles = useStyles()
  return <Text style={styles.alone}>{strings.groups.alone}</Text>
}

function RosterSkeleton() {
  const styles = useStyles()
  return (
    <View style={styles.skeleton}>
      <Skeleton height={68} rounded='lg' />
      <Skeleton height={68} rounded='lg' />
    </View>
  )
}

function Separator() {
  const styles = useStyles()
  return <View style={styles.separator} />
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: space.xl, paddingTop: space.lg },
  header: { gap: space.lg, paddingBottom: space.sm },
  map: { height: 260, borderRadius: radius.lg },
  separator: { height: space.sm },
  skeleton: { gap: space.sm },
  alone: { ...font.body, color: colors.mutedForeground },
  waiting: { ...font.label, color: colors.warning },
}))
