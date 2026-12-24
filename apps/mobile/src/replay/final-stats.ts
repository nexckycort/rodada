import type { RideStats } from '@rodada/core'
import { formatDuration } from '../i18n/format'
import { strings } from '../i18n/strings'
import type { useFormat } from '../settings/use-format'

export const finalStats = (
  stats: RideStats,
  format: ReturnType<typeof useFormat>
) => [
  {
    label: strings.rides.summary.distance,
    value: format.distance(stats.distanceM),
  },
  {
    label: strings.rides.summary.movingTime,
    value: formatDuration(stats.movingS),
  },
  {
    label: strings.rides.summary.maxSpeed,
    value: format.speed(stats.maxKmh),
  },
  ...(stats.maxAltM === null
    ? []
    : [
        {
          label: strings.rides.summary.elevationGain,
          value: format.altitude(stats.elevationGainM),
        },
      ]),
  { label: strings.rides.summary.stops, value: String(stats.stopCount) },
]
