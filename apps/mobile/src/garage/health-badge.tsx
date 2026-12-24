import type { Bike } from '@rodada/core'
import { region, strings } from '../i18n/strings'
import { useToday } from '../papers/use-today'
import { bikeAttention } from './attention'
import type { Garage } from './records'
import { StatusBadge } from './status-badge'

const LABELS = {
  unknown: strings.home.healthUnknown,
  ok: strings.home.healthOk,
  warning: strings.home.healthWarning,
  expired: strings.home.healthExpired,
}

export function HealthBadge({ bike, garage }: { bike: Bike; garage: Garage }) {
  const { tone } = bikeAttention(bike, garage, useToday(), region)
  return <StatusBadge tone={tone} label={LABELS[tone]} />
}
