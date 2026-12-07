import type { Stop } from '@rodada/core'
import type { ReactNode } from 'react'
import { FlatList, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CardTitle } from '../../components/ui/card'
import { font, space } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import type { RideDetail } from '../../storage/rides'
import { createStyles } from '../../theme/use-theme'
import { useSetRideCrop } from '../queries'
import { StopCard } from './stop-card'

export function StopList({
  ride,
  header,
  footer,
}: {
  ride: RideDetail
  header: ReactNode
  footer: ReactNode
}) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const { mutate } = useSetRideCrop(ride.id)
  const from = ride.crop?.from ?? ride.startedAt
  const to =
    ride.crop?.to ?? ride.endedAt ?? ride.samples.at(-1)?.t ?? ride.startedAt
  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + space.xxl },
      ]}
      data={ride.stops}
      keyExtractor={stopKey}
      renderItem={({ item }) => (
        <StopCard
          rideId={ride.id}
          stop={item}
          onStartHere={() => mutate({ from: item.endedAt, to })}
          onEndHere={() => mutate({ from, to: item.startedAt })}
        />
      )}
      ListHeaderComponent={
        <View style={styles.section}>
          {header}
          <CardTitle>{strings.rides.summary.stopsTitle}</CardTitle>
        </View>
      }
      ListHeaderComponentStyle={styles.header}
      ListEmptyComponent={
        <Text style={styles.empty}>{strings.rides.summary.noStops}</Text>
      }
      ItemSeparatorComponent={StopSeparator}
      ListFooterComponent={<View style={styles.footer}>{footer}</View>}
    />
  )
}

const stopKey = (stop: Stop) => stop.id

function StopSeparator() {
  const styles = useStyles()
  return <View style={styles.separator} />
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: space.xl, paddingTop: space.lg },
  section: { gap: space.lg },
  header: { marginBottom: space.md },
  footer: { marginTop: space.lg },
  separator: { height: space.md },
  empty: { ...font.body, color: colors.mutedForeground },
}))
