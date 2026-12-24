import { router } from 'expo-router'
import { FlatList, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, ButtonText } from '../components/ui/button'
import { ListGroup, ListRow, RowChevron } from '../components/ui/list-row'
import { CenteredMessage, ScreenTitle } from '../components/ui/screen'
import { Skeleton } from '../components/ui/skeleton'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import type { RideSummary } from '../storage/rides'
import { createStyles } from '../theme/use-theme'
import { useRides } from './queries'
import { RideListItem } from './ride-list-item'
import { TotalsHeader } from './totals-header'

export function HistoryScreen() {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const { data, refetch, isRefetching, isPending, isError } = useRides()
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
      data={data ?? []}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      onRefresh={() => void refetch()}
      refreshing={isRefetching}
      ListHeaderComponent={
        <View style={styles.header}>
          <ScreenTitle>{strings.rides.history.title}</ScreenTitle>
          <TotalsHeader />
          <ListGroup>
            <ListRow
              icon={{ ios: 'map', android: 'route', web: 'route' }}
              title={strings.routes.title}
              meta={strings.routes.entryHint}
              onPress={() => router.push('/routes')}
            >
              <RowChevron />
            </ListRow>
          </ListGroup>
        </View>
      }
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
            title={strings.rides.history.empty}
            body={strings.rides.history.emptyHint}
          />
        )
      }
    />
  )
}

const keyExtractor = (ride: RideSummary) => ride.id

const renderItem = ({ item }: { item: RideSummary }) => (
  <RideListItem ride={item} />
)

function Separator() {
  const styles = useStyles()
  return <View style={styles.separator} />
}

function ListSkeleton() {
  const styles = useStyles()
  return (
    <View style={styles.skeleton}>
      <Skeleton height={110} rounded='lg' />
      <Skeleton height={110} rounded='lg' />
      <Skeleton height={110} rounded='lg' />
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: space.xl },
  header: { gap: space.lg, paddingBottom: space.lg },
  separator: { height: space.md },
  skeleton: { gap: space.sm },
}))
