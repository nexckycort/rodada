import type { ElevationPoint } from '@rodada/core'
import { sunset } from '@rodada/theme'
import {
  Canvas,
  LinearGradient,
  Line,
  Path,
  Skia,
  vec,
} from '@shopify/react-native-skia'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Card, CardTitle } from '../../components/ui/card'
import { font, space } from '../../components/ui/tokens'
import { strings } from '../../i18n/strings'
import { useFormat } from '../../settings/use-format'
import { createStyles, useColors } from '../../theme/use-theme'

const HEIGHT = 128
const GRID = [8, HEIGHT / 2, HEIGHT - 8]

export function ElevationCard({
  elevation,
}: {
  elevation: readonly ElevationPoint[]
}) {
  const styles = useStyles()
  return (
    <Card>
      <CardTitle>{strings.rides.summary.elevation}</CardTitle>
      {elevation.length < 2 ? (
        <Text style={styles.empty}>{strings.rides.summary.noElevation}</Text>
      ) : (
        <Profile elevation={elevation} />
      )}
    </Card>
  )
}

function Profile({ elevation }: { elevation: readonly ElevationPoint[] }) {
  const styles = useStyles()
  const colors = useColors()
  const format = useFormat()
  const [width, setWidth] = useState(0)
  const range = elevation.reduce(
    (current, point) => ({
      min: Math.min(current.min, point.altM),
      max: Math.max(current.max, point.altM),
    }),
    { min: Infinity, max: -Infinity }
  )
  const firstDistance = elevation[0]?.distanceM ?? 0
  const lastDistance = elevation.at(-1)?.distanceM ?? 0
  const total = Math.max(lastDistance - firstDistance, 1)
  const span = Math.max(range.max - range.min, 1)
  const { profile, area } = paths(
    elevation,
    width,
    firstDistance,
    total,
    range.min,
    span
  )
  return (
    <View
      accessible
      accessibilityLabel={`${strings.rides.summary.altMin} ${format.altitude(range.min)}, ${strings.rides.summary.altMax} ${format.altitude(range.max)}`}
    >
      <View style={styles.axis}>
        <Text style={styles.maximum}>{format.altitude(range.max)}</Text>
        <Text
          style={styles.minimum}
        >{`${strings.rides.summary.altMin} ${format.altitude(range.min)}`}</Text>
      </View>
      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={styles.chart}
      >
        {width > 4 ? (
          <Canvas style={styles.canvas}>
            {GRID.map((y) => (
              <Line
                key={y}
                p1={vec(0, y)}
                p2={vec(width, y)}
                strokeWidth={1}
                color={colors.border}
              />
            ))}
            <Path path={area}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(0, HEIGHT)}
                colors={[colors.routeGlow, colors.clear]}
              />
            </Path>
            <Path
              path={profile}
              {...STROKE}
              strokeWidth={2.5}
              strokeJoin='round'
              strokeCap='round'
            >
              <LinearGradient
                start={vec(0, HEIGHT)}
                end={vec(width, 0)}
                colors={sunset(colors)}
              />
            </Path>
          </Canvas>
        ) : null}
      </View>
      <View style={styles.axis}>
        <Text style={styles.minimum}>{format.distance(0)}</Text>
        <Text style={styles.minimum}>{format.distance(lastDistance)}</Text>
      </View>
    </View>
  )
}

const paths = (
  elevation: readonly ElevationPoint[],
  width: number,
  firstDistance: number,
  total: number,
  min: number,
  span: number
) => {
  const draw = Skia.PathBuilder.Make()
  elevation.forEach((point, index) => {
    const x = 2 + ((point.distanceM - firstDistance) / total) * (width - 4)
    const y = 8 + (1 - (point.altM - min) / span) * (HEIGHT - 16)
    if (index === 0) draw.moveTo(x, y)
    if (index > 0) draw.lineTo(x, y)
  })
  const profile = draw.build()
  const area = draw
    .lineTo(Math.max(2, draw.getLastPt().x), HEIGHT)
    .lineTo(2, HEIGHT)
    .close()
    .detach()
  return { profile, area }
}

const useStyles = createStyles((colors) => ({
  chart: { height: HEIGHT, marginVertical: space.xs },
  canvas: { flex: 1 },
  axis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
  },
  empty: { ...font.body, color: colors.mutedForeground },
  maximum: { ...font.value, color: colors.primary },
  minimum: { ...font.label, color: colors.mutedForeground },
}))

const STROKE = { style: 'stroke' } as const
