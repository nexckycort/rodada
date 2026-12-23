import type { Bike } from '@rodada/core'
import { router } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { FlatList, Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { CenteredMessage, ScreenTitle } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { SurfaceWash } from '../components/ui/surface-wash'
import { SymbolTile } from '../components/ui/symbol-tile'
import { font, radius, space } from '../components/ui/tokens'
import { formatNumber } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { hasBackend } from '../lib/backend'
import { BikePapers } from '../papers/documents-panel'
import { createStyles, useColors } from '../theme/use-theme'
import { useActiveBike, useBikes, useSetActiveBike } from './queries'

const bikeIcon = {
  ios: 'motorcycle',
  android: 'two_wheeler',
  web: 'two_wheeler',
} as const
const bikeKey = (bike: Bike) => bike.id

export function BikeScreen() {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const { data, isPending, isError, refetch } = useBikes()
  const active = useActiveBike()
  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + space.lg,
          paddingBottom: insets.bottom + space.xxl,
        },
      ]}
      data={data}
      keyExtractor={bikeKey}
      renderItem={({ item }) => (
        <BikeRow bike={item} active={item.id === active.data?.id} />
      )}
      ListHeaderComponent={
        <View style={styles.header}>
          <ScreenTitle>{strings.bike.title}</ScreenTitle>
          <Button
            size='lg'
            variant='outline'
            onPress={() =>
              router.push({ pathname: '/bike/[id]', params: { id: 'new' } })
            }
          >
            <ButtonIcon name={{ ios: 'plus', android: 'add', web: 'add' }} />
            <ButtonText>{strings.bike.add}</ButtonText>
          </Button>
        </View>
      }
      ListEmptyComponent={
        isPending ? (
          <View style={styles.header}>
            <Skeleton height={150} rounded='lg' />
            <Skeleton height={130} rounded='lg' />
          </View>
        ) : isError ? (
          <CenteredMessage title={strings.common.loadError}>
            <Button variant='secondary' onPress={() => void refetch()}>
              <ButtonText>{strings.common.retry}</ButtonText>
            </Button>
          </CenteredMessage>
        ) : (
          <CenteredMessage
            title={strings.bike.empty}
            body={strings.bike.emptyHint}
          >
            <SymbolTile name={bikeIcon} />
          </CenteredMessage>
        )
      }
    />
  )
}

function BikeRow({ bike, active }: { bike: Bike; active: boolean }) {
  const styles = useStyles()
  const colors = useColors()
  const { mutate, isPending } = useSetActiveBike()
  const details = [bike.brand, bike.model, bike.cc ? `${bike.cc} cc` : null]
    .filter((part) => part !== null && part !== '')
    .join(' · ')
  return (
    <View style={[styles.card, active ? styles.activeCard : null]}>
      {active ? <SurfaceWash /> : null}
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={`${strings.bike.edit}: ${bike.name}`}
        android_ripple={{ color: colors.pressed }}
        onPress={() =>
          router.push({ pathname: '/bike/[id]', params: { id: bike.id } })
        }
        style={styles.row}
      >
        <SymbolTile name={bikeIcon} />
        <View style={styles.body}>
          <Text style={styles.name}>{bike.name}</Text>
          {details ? <Text style={styles.meta}>{details}</Text> : null}
        </View>
        {active ? (
          <Text style={styles.badge}>{strings.bike.active}</Text>
        ) : null}
        <SymbolView
          name={{
            ios: 'chevron.right',
            android: 'chevron_right',
            web: 'chevron_right',
          }}
          tintColor={colors.mutedForeground}
          size={16}
        />
      </Pressable>
      <View style={styles.odometer}>
        <Text style={styles.meta}>{strings.bike.odometer}</Text>
        <Text
          style={styles.reading}
        >{`${formatNumber(bike.odometerKm, locale)} km`}</Text>
      </View>
      {hasBackend ? <BikePapers bikeId={bike.id} /> : null}
      {active ? null : (
        <Button
          size='sm'
          variant='ghost'
          disabled={isPending}
          onPress={() => mutate(bike.id)}
        >
          <ButtonText>{strings.bike.setActive}</ButtonText>
        </Button>
      )}
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: space.xl },
  header: { gap: space.md, marginBottom: space.lg },
  card: {
    marginBottom: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    backgroundColor: colors.card,
  },
  activeCard: { borderColor: colors.primary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
  },
  body: { flex: 1, gap: 2 },
  odometer: {
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  reading: { ...font.value, color: colors.foreground },
  name: { ...font.heading, color: colors.foreground },
  meta: { ...font.label, fontWeight: '400', color: colors.mutedForeground },
  badge: {
    ...font.label,
    overflow: 'hidden',
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    color: colors.primaryForeground,
    backgroundColor: colors.primary,
  },
}))
