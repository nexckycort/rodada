import type { LeanAnalysis } from '@rodada/core'
import { Text, View } from 'react-native'
import { Card, CardTitle } from '../../components/ui/card'
import { StatGrid, StatTile } from '../../components/ui/stat-tile'
import { font, radius, space } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import { createStyles } from '../../theme/use-theme'

export function LeanCard({ lean }: { lean: LeanAnalysis | null }) {
  const styles = useStyles()
  return (
    <Card>
      <CardTitle>{strings.lean.title}</CardTitle>
      {lean === null ? (
        <Text style={styles.muted}>{strings.lean.empty}</Text>
      ) : (
        <LeanEstimate lean={lean} />
      )}
    </Card>
  )
}

function LeanEstimate({ lean }: { lean: LeanAnalysis }) {
  const styles = useStyles()
  const longest = Math.max(
    ...lean.buckets.flatMap((bucket) => [bucket.leftS, bucket.rightS])
  )
  return (
    <>
      <StatGrid>
        <StatTile
          label={strings.lean.maxLeft}
          value={degrees(lean.maxLeftDeg)}
        />
        <StatTile
          label={strings.lean.maxRight}
          value={degrees(lean.maxRightDeg)}
        />
      </StatGrid>
      <Text style={styles.muted}>{strings.lean.distribution}</Text>
      <View style={styles.rows}>
        <View
          style={styles.row}
          accessibilityElementsHidden
          importantForAccessibility='no-hide-descendants'
        >
          <Text style={[styles.side, styles.left]}>{strings.lean.left}</Text>
          <Text style={styles.side}>{strings.lean.right}</Text>
        </View>
        {lean.buckets.map((bucket) => (
          <BucketRow
            key={bucket.fromDeg}
            range={strings.lean.range(bucket.fromDeg, bucket.toDeg)}
            left={{
              share: share(bucket.leftS, lean.measuredS),
              length: bucket.leftS / longest,
            }}
            right={{
              share: share(bucket.rightS, lean.measuredS),
              length: bucket.rightS / longest,
            }}
          />
        ))}
      </View>
      <Text style={styles.muted}>{strings.lean.hint}</Text>
    </>
  )
}

type Side = { readonly share: string; readonly length: number }

function BucketRow({
  range,
  left,
  right,
}: {
  range: string
  left: Side
  right: Side
}) {
  const styles = useStyles()
  return (
    <View
      accessible
      accessibilityLabel={strings.lean.rowLabel(range, left.share, right.share)}
      style={styles.bucket}
    >
      <View style={styles.row}>
        <Text style={styles.share}>{left.share}</Text>
        <Text style={styles.range}>{range}</Text>
        <Text style={[styles.share, styles.end]}>{right.share}</Text>
      </View>
      <View style={styles.row}>
        <View style={[styles.track, styles.leftTrack]}>
          <View style={[styles.bar, { width: percent(left.length) }]} />
        </View>
        <View style={styles.track}>
          <View style={[styles.bar, { width: percent(right.length) }]} />
        </View>
      </View>
    </View>
  )
}

const degrees = (value: number) => `${Math.round(value)}°`

const percent = (ratio: number) => `${Math.round(ratio * 100)}%` as const

const share = (seconds: number, total: number) =>
  strings.lean.share((seconds / total) * 100)

const useStyles = createStyles((colors) => ({
  muted: { ...font.label, color: colors.mutedForeground },
  rows: { gap: space.md },
  bucket: { gap: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  side: { ...font.label, flex: 1, color: colors.foreground },
  left: { textAlign: 'right' },
  range: { ...font.label, color: colors.foreground, textAlign: 'center' },
  share: {
    ...font.label,
    flex: 1,
    color: colors.mutedForeground,
    fontVariant: ['tabular-nums'],
  },
  end: { textAlign: 'right' },
  track: {
    flex: 1,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.muted,
    overflow: 'hidden',
  },
  leftTrack: { alignItems: 'flex-end' },
  bar: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
}))
