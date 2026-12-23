import { useState } from 'react'
import { Text, View } from 'react-native'
import { Card } from '../components/ui/card'
import { Kicker } from '../components/ui/kicker'
import { Segmented } from '../components/ui/segmented'
import { Skeleton } from '../components/ui/skeleton'
import { SurfaceWash } from '../components/ui/surface-wash'
import { font, space } from '../components/ui/tokens'
import { formatDuration } from '../i18n/format'
import { strings } from '../i18n/strings'
import { useFormat } from '../settings/use-format'
import type { TotalsRange } from '../storage/totals-range'
import { createStyles } from '../theme/use-theme'
import { useTotals } from './queries'

const RANGES = [
  'week',
  'month',
  'year',
] as const satisfies readonly TotalsRange[]

export function TotalsHeader() {
  const styles = useStyles()
  const [range, setRange] = useState<(typeof RANGES)[number]>('week')
  const totals = useTotals(range)
  const format = useFormat()
  return (
    <Card style={styles.card}>
      <SurfaceWash />
      <Segmented
        options={RANGES}
        value={range}
        labels={strings.rides.history}
        onChange={setRange}
      />
      <View style={styles.metrics}>
        <Kicker>{strings.rides.summary.distance}</Kicker>
        {totals.data ? (
          <>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
              {format.distance(totals.data.distanceM)}
            </Text>
            <Text style={styles.detail}>
              {`${strings.rides.history.rideCount(totals.data.rides)} · ${formatDuration(totals.data.movingS)}`}
            </Text>
          </>
        ) : totals.isError ? (
          <Text style={styles.detail}>{strings.common.loadError}</Text>
        ) : (
          <>
            <Skeleton height={48} width='60%' />
            <Skeleton height={18} width='46%' />
          </>
        )}
      </View>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  card: { padding: space.lg, gap: space.lg },
  metrics: { paddingHorizontal: space.xs, gap: space.xs },
  value: {
    ...font.display,
    fontSize: 60,
    lineHeight: 62,
    color: colors.foreground,
  },
  detail: { ...font.label, color: colors.mutedForeground },
}))
