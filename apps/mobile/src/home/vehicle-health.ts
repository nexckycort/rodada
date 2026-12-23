import type { FinesSummary } from '@rodada/contracts'
import { documentStatus } from '../papers/legal-status'

export type VehicleHealth = 'ok' | 'warning' | 'expired'

export type VehicleDates = {
  readonly soatExpiresOn: string | null
  readonly inspectionExpiresOn: string | null
}

export const vehicleHealth = (
  dates: VehicleDates,
  fines: Pick<FinesSummary, 'overdueCount'> | null,
  today: Date
): VehicleHealth => {
  const expired =
    documentStatus(dates.soatExpiresOn, today) === 'expired' ||
    documentStatus(dates.inspectionExpiresOn, today) === 'expired' ||
    (fines?.overdueCount ?? 0) > 0
  if (expired) return 'expired'
  const warning =
    fines === null ||
    dates.soatExpiresOn === null ||
    dates.inspectionExpiresOn === null ||
    documentStatus(dates.soatExpiresOn, today) === 'expiring' ||
    documentStatus(dates.inspectionExpiresOn, today) === 'expiring'
  return warning ? 'warning' : 'ok'
}
