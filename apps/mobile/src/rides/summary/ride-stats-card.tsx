import type { RideStats } from '@rodada/core'
import { Card, CardTitle } from '../../components/ui/card'
import { StatGrid, StatTile } from '../../components/ui/stat-tile'
import { formatDuration } from '../../i18n/format'
import { strings } from '../../i18n/strings'
import { useFormat } from '../../settings/use-format'

export function RideStatsCard({ stats }: { stats: RideStats }) {
  const format = useFormat()
  const labels = strings.rides.summary
  const altitude = (value: number | null) =>
    value === null ? '—' : format.altitude(value)
  return (
    <Card>
      <CardTitle>{labels.stats}</CardTitle>
      <StatGrid>
        <StatTile label={labels.maxSpeed} value={format.speed(stats.maxKmh)} />
        <StatTile
          label={labels.totalTime}
          value={formatDuration(stats.elapsedS)}
        />
        <StatTile
          label={labels.avgMoving}
          value={format.speed(stats.avgMovingKmh)}
        />
        <StatTile
          label={labels.avgTotal}
          value={format.speed(stats.avgTotalKmh)}
        />
        <StatTile label={labels.stops} value={String(stats.stopCount)} />
        <StatTile
          label={labels.stoppedTime}
          value={formatDuration(stats.stoppedS)}
        />
        <StatTile
          label={labels.elevationGain}
          value={format.altitude(stats.elevationGainM)}
        />
        <StatTile
          label={labels.elevationLoss}
          value={format.altitude(stats.elevationLossM)}
        />
        <StatTile label={labels.altMin} value={altitude(stats.minAltM)} />
        <StatTile label={labels.altMax} value={altitude(stats.maxAltM)} />
      </StatGrid>
    </Card>
  )
}
