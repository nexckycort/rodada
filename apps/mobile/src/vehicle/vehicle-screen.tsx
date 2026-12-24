import type { Bike } from '@rodada/core'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BikeHeroImage } from '../bike/bike-hero-image'
import { useSetActiveBike } from '../bike/queries'
import { Chip, ChipGroup } from '../components/ui/chip'
import { Skeleton } from '../components/ui/skeleton'
import { font, MIN_TOUCH, radius, space } from '../components/ui/tokens'
import { CareTab } from '../garage/care-tab'
import { CostsTab } from '../garage/costs-tab'
import { DocumentsTab } from '../garage/documents-tab'
import { FuelTab } from '../garage/fuel-tab'
import { HealthBadge } from '../garage/health-badge'
import { OverviewTab } from '../garage/overview-tab'
import { useGarage } from '../garage/queries'
import type { Garage } from '../garage/records'
import { strings } from '../i18n/strings'
import { createStyles, useColors } from '../theme/use-theme'
import { type Tab, TabRow } from './tab-row'

const TAB_VIEWS: Record<
  Tab,
  (props: { bike: Bike; garage: Garage }) => React.ReactNode
> = {
  overview: OverviewTab,
  care: CareTab,
  fuel: FuelTab,
  costs: CostsTab,
  documents: DocumentsTab,
}

export function VehicleScreen({
  bike,
  bikes,
}: {
  bike: Bike
  bikes: readonly Bike[]
}) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const garage = useGarage(bike.id)
  const requested = useLocalSearchParams<{ tab?: string }>().tab
  const [tab, setTab] = useState<Tab>(() => tabFrom(requested))
  const [lastRequested, setLastRequested] = useState(requested)
  if (requested !== lastRequested) {
    setLastRequested(requested)
    setTab(tabFrom(requested))
  }
  const TabView = TAB_VIEWS[tab]
  return (
    <ScrollView
      stickyHeaderIndices={[1]}
      style={[styles.screen, { marginTop: insets.top }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.top}>
        <BikeHeader bike={bike} garage={garage.data ?? null} />
        <BikeSwitcher bike={bike} bikes={bikes} />
      </View>
      <TabRow value={tab} onChange={setTab} />
      <View style={styles.tabContent}>
        {garage.data ? (
          <TabView bike={bike} garage={garage.data} />
        ) : (
          <GarageSkeleton />
        )}
      </View>
    </ScrollView>
  )
}

const tabFrom = (requested: string | undefined): Tab =>
  requested !== undefined && isTab(requested) ? requested : 'overview'

const isTab = (value: string): value is Tab => Object.hasOwn(TAB_VIEWS, value)

function BikeHeader({ bike, garage }: { bike: Bike; garage: Garage | null }) {
  const styles = useStyles()
  const colors = useColors()
  const { push } = useRouter()
  const details = [bike.brand, bike.year, bike.cc ? `${bike.cc} cc` : null]
    .filter(Boolean)
    .join(' · ')
  return (
    <View>
      <BikeHeroImage style={styles.heroImage} />
      <View style={styles.identity}>
        <View style={styles.names}>
          <Text numberOfLines={2} style={styles.name}>
            {bike.model ?? bike.name}
          </Text>
          <View style={styles.metaRow}>
            {bike.plate ? <Text style={styles.plate}>{bike.plate}</Text> : null}
            {details === '' ? null : (
              <Text style={styles.details}>{details}</Text>
            )}
          </View>
        </View>
        {garage ? <HealthBadge bike={bike} garage={garage} /> : null}
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={strings.vehicle.editBike}
          hitSlop={8}
          onPress={() =>
            push({ pathname: '/bike/[id]', params: { id: bike.id } })
          }
          style={styles.edit}
        >
          <SymbolView
            name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
            size={22}
            tintColor={colors.foreground}
          />
        </Pressable>
      </View>
    </View>
  )
}

function BikeSwitcher({ bike, bikes }: { bike: Bike; bikes: readonly Bike[] }) {
  const { mutate } = useSetActiveBike()
  const { push } = useRouter()
  return (
    <ChipGroup>
      {(bikes.length > 1 ? bikes : []).map((candidate) => (
        <Chip
          key={candidate.id}
          label={candidate.name}
          selected={candidate.id === bike.id}
          onPress={() => mutate(candidate.id)}
        />
      ))}
      <Chip
        icon={{ ios: 'plus', android: 'add', web: 'add' }}
        label={strings.vehicle.addBike}
        selected={false}
        onPress={() => push({ pathname: '/bike/[id]', params: { id: 'new' } })}
      />
    </ChipGroup>
  )
}

function GarageSkeleton() {
  return (
    <>
      <Skeleton height={48} rounded='md' />
      <Skeleton height={76} rounded='lg' />
      <Skeleton height={76} rounded='lg' />
      <Skeleton height={140} rounded='lg' />
    </>
  )
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1 },
  content: { paddingBottom: space.xxl },
  top: { gap: space.md, paddingHorizontal: space.lg },
  heroImage: { height: 200, marginHorizontal: -space.lg },
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  names: { flex: 1, gap: space.xs },
  name: {
    ...font.title,
    color: colors.foreground,
    textTransform: 'uppercase',
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  plate: {
    ...font.label,
    color: colors.foreground,
    backgroundColor: colors.muted,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  details: { ...font.label, color: colors.mutedForeground, flexShrink: 1 },
  edit: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabContent: { gap: space.lg, paddingHorizontal: space.lg },
}))
