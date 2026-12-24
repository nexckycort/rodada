import type { Stop } from '@rodada/core'
import { formatDuration } from '../i18n/format'
import { stopLabel } from '../stops/stop-kind'

export const stopName = (stop: Stop) => stop.placeName ?? stopLabel(stop.kind)

export const stopDetail = (stop: Stop) =>
  stop.placeName === null
    ? formatDuration(stop.durationS)
    : `${stopLabel(stop.kind)} · ${formatDuration(stop.durationS)}`
