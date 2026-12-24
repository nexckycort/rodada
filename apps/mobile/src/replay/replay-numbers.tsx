import type { RideStats } from '@rodada/core'
import { View } from 'react-native'
import { CardTitle } from '../components/ui/card'
import { StatGrid, StatTile } from '../components/ui/stat-tile'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useFormat } from '../settings/use-format'
import { createStyles } from '../theme/use-theme'
import { finalStats } from './final-stats'
import { useFrame, usePlaybackState } from './use-playback'

const NUMBERS_PER_SECOND = 5

export function ReplayNumbers({ stats }: { stats: RideStats }) {
  const styles = useStyles()
  const { phase } = useFrame(NUMBERS_PER_SECOND)
  const started = usePlaybackState((state) => state.timeS > 0)
  return (
    <View style={styles.numbers}>
      {started && phase === 'outro' ? (
        <FinalNumbers stats={stats} />
      ) : (
        <LiveNumbers />
      )}
    </View>
  )
}

function LiveNumbers() {
  const format = useFormat()
  const frame = useFrame(NUMBERS_PER_SECOND)
  return (
    <StatGrid>
      <StatTile
        label={
          frame.kmh === null ? strings.replay.gap : strings.rides.record.speed
        }
        value={
          frame.kmh === null ? strings.replay.noSpeed : format.speed(frame.kmh)
        }
      />
      <StatTile
        label={strings.rides.summary.distance}
        value={format.distance(frame.distanceM)}
      />
      {frame.altM === null ? null : (
        <StatTile
          label={strings.replay.altitude}
          value={format.altitude(frame.altM)}
        />
      )}
    </StatGrid>
  )
}

function FinalNumbers({ stats }: { stats: RideStats }) {
  const format = useFormat()
  return (
    <>
      <CardTitle>{strings.replay.finished}</CardTitle>
      <StatGrid>
        {finalStats(stats, format).map((stat) => (
          <StatTile key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </StatGrid>
    </>
  )
}

const useStyles = createStyles(() => ({
  numbers: { minHeight: 124, gap: space.md },
}))
