import type { LatLon } from '@rodada/core'
import { sunset } from '@rodada/theme'
import {
  Canvas,
  Circle,
  LinearGradient,
  Line,
  Path,
  Skia,
  vec,
} from '@shopify/react-native-skia'
import { projectTrack } from '../map/geo'
import { useColors } from '../theme/use-theme'

const GRID = [0.25, 0.5, 0.75]

export function TrackPreview({
  tracks,
  size,
  strokeWidth = 3,
}: {
  tracks: readonly (readonly LatLon[])[]
  size: number
  strokeWidth?: number
}) {
  const colors = useColors()
  const { path, start, end } = trackDrawing(tracks, size)
  return (
    <Canvas style={{ width: size, height: size }}>
      {GRID.map((fraction) => (
        <Line
          key={fraction}
          p1={vec(0, size * fraction)}
          p2={vec(size, size * fraction)}
          color={colors.border}
          strokeWidth={1}
          opacity={0.55}
        />
      ))}
      {GRID.map((fraction) => (
        <Line
          key={fraction}
          p1={vec(size * fraction, 0)}
          p2={vec(size * fraction, size)}
          color={colors.border}
          strokeWidth={1}
          opacity={0.55}
        />
      ))}
      <Path
        path={path}
        {...STROKE}
        strokeWidth={strokeWidth * 3}
        strokeJoin='round'
        strokeCap='round'
        color={colors.routeGlow}
      />
      <Path
        path={path}
        {...STROKE}
        strokeWidth={strokeWidth}
        strokeJoin='round'
        strokeCap='round'
      >
        <LinearGradient
          start={vec(0, size)}
          end={vec(size, 0)}
          colors={sunset(colors)}
        />
      </Path>
      {start ? (
        <Circle c={start} r={strokeWidth + 1} color={colors.route} />
      ) : null}
      {start ? (
        <Circle c={start} r={strokeWidth - 0.5} color={colors.card} />
      ) : null}
      {end ? (
        <Circle c={end} r={strokeWidth + 1} color={colors.routeEnd} />
      ) : null}
    </Canvas>
  )
}

const trackDrawing = (tracks: readonly (readonly LatLon[])[], size: number) => {
  const points = projectTrack(tracks.flat(), size, size, size * 0.14)
  const builder = Skia.PathBuilder.Make()
  tracks.reduce((offset, track) => {
    points.slice(offset, offset + track.length).forEach((point, index) => {
      if (index === 0) builder.moveTo(point.x, point.y)
      if (index > 0) builder.lineTo(point.x, point.y)
    })
    return offset + track.length
  }, 0)
  return { path: builder.detach(), start: points[0], end: points.at(-1) }
}

const STROKE = { style: 'stroke' } as const
