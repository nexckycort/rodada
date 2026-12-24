import { useRouter } from 'expo-router'
import { memo } from 'react'
import { Alert, FlatList, Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { RowChevron } from '../components/ui/list-row'
import { CenteredMessage } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { hasBackend } from '../lib/backend'
import { TrackPreview } from '../rides/track-preview'
import { useFormat } from '../settings/use-format'
import { createStyles, useColors } from '../theme/use-theme'
import { useImportRoutes, useRoutes } from './queries'
import type { RouteSummary } from './route-row'

export function RoutesScreen() {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const { data, isPending, isError, refetch } = useRoutes()
  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + space.xxl },
      ]}
      data={data ?? []}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={<ImportCard />}
      ListEmptyComponent={
        isPending ? (
          <ListSkeleton />
        ) : isError ? (
          <CenteredMessage title={strings.common.loadError}>
            <Button variant='secondary' onPress={() => void refetch()}>
              <ButtonText>{strings.common.retry}</ButtonText>
            </Button>
          </CenteredMessage>
        ) : (
          <CenteredMessage
            title={strings.routes.empty}
            body={strings.routes.emptyHint}
          />
        )
      }
    />
  )
}

function ImportCard() {
  const styles = useStyles()
  const { push } = useRouter()
  const { mutate, isPending } = useImportRoutes()
  const onImport = () =>
    mutate(undefined, {
      onSuccess: (ids) => {
        if (ids === null) return
        const [id] = ids
        if (id === undefined) return Alert.alert(strings.routes.importEmpty)
        if (ids.length > 1)
          return Alert.alert(strings.routes.imported(ids.length))
        push({ pathname: '/route/[id]', params: { id } })
      },
      onError: () => Alert.alert(strings.routes.importError),
    })
  return (
    <View style={styles.header}>
      {hasBackend ? <PlanButton /> : null}
      <Text style={styles.hint}>{strings.routes.importHint}</Text>
      <Button variant='outline' disabled={isPending} onPress={onImport}>
        {isPending ? (
          <ButtonSpinner />
        ) : (
          <ButtonIcon
            name={{
              ios: 'square.and.arrow.down',
              android: 'upload_file',
              web: 'upload_file',
            }}
          />
        )}
        <ButtonText>{strings.routes.import}</ButtonText>
      </Button>
    </View>
  )
}

function PlanButton() {
  const { push } = useRouter()
  return (
    <Button size='lg' onPress={() => push('/plan')}>
      <ButtonIcon name={{ ios: 'map', android: 'route', web: 'route' }} />
      <ButtonText>{strings.plan.entry}</ButtonText>
    </Button>
  )
}

const RouteItem = memo(function RouteItem({ route }: { route: RouteSummary }) {
  const styles = useStyles()
  const colors = useColors()
  const format = useFormat()
  const { push } = useRouter()
  const meta = [
    format.distance(route.distanceM),
    route.gainM === null
      ? null
      : `${strings.routes.climb} ${format.altitude(route.gainM)}`,
  ]
    .filter((part) => part !== null)
    .join(' · ')
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={`${route.name}, ${meta}`}
      android_ripple={{ color: colors.pressed }}
      onPress={() =>
        push({ pathname: '/route/[id]', params: { id: route.id } })
      }
      style={styles.item}
    >
      <View style={styles.preview}>
        <TrackPreview tracks={[route.previewTrack]} size={PREVIEW_SIZE} />
      </View>
      <View style={styles.body}>
        <Text numberOfLines={2} style={styles.name}>
          {route.name}
        </Text>
        <Text style={styles.hint}>{meta}</Text>
      </View>
      <RowChevron />
    </Pressable>
  )
})

const keyExtractor = (route: RouteSummary) => route.id

const renderItem = ({ item }: { item: RouteSummary }) => (
  <RouteItem route={item} />
)

function Separator() {
  const styles = useStyles()
  return <View style={styles.separator} />
}

function ListSkeleton() {
  const styles = useStyles()
  return (
    <View style={styles.skeleton}>
      <Skeleton height={90} rounded='lg' />
      <Skeleton height={90} rounded='lg' />
      <Skeleton height={90} rounded='lg' />
    </View>
  )
}

const PREVIEW_SIZE = 64

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: space.xl, paddingTop: space.lg },
  header: { gap: space.md, paddingBottom: space.lg },
  hint: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
  separator: { height: space.md },
  skeleton: { gap: space.md },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  preview: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: colors.muted,
  },
  body: { flex: 1, gap: 2 },
  name: { ...font.heading, color: colors.foreground },
}))
