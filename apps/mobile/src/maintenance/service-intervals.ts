import type { MaintenanceKind } from '@rodada/contracts'

export type ServiceForecast = {
  readonly kind: MaintenanceKind
  readonly dueInKm: number | null
  readonly dueOn: Date | null
  readonly progress: number | null
}

const INTERVAL_KINDS: readonly {
  readonly kind: MaintenanceKind
  readonly everyKm?: number
  readonly everyMonths?: number
}[] = [
  { kind: 'oil', everyKm: 3000 },
  { kind: 'chain', everyKm: 3000 },
  { kind: 'general-inspection', everyMonths: 6 },
  { kind: 'tires', everyKm: 10000 },
  { kind: 'battery', everyMonths: 12 },
  { kind: 'vehicle-tax', everyMonths: 12 },
]

const nextKm = (lastOdometer: number, everyKm: number) => lastOdometer + everyKm

const nextDate = (last: Date, everyMonths: number) => {
  const due = new Date(last)
  due.setMonth(due.getMonth() + everyMonths)
  return due
}

export const forecastServices = (
  records: readonly {
    readonly kind: string
    readonly performedAt: number
    readonly odometerKm: number | null
  }[],
  currentKm: number
): readonly ServiceForecast[] =>
  INTERVAL_KINDS.flatMap(({ kind, everyKm, everyMonths }) => {
    const last = [...records]
      .filter((record) => record.kind === kind)
      .sort((a, b) => b.performedAt - a.performedAt)[0]
    if (last === undefined || last.odometerKm === null) return []
    const dueInKm =
      everyKm !== undefined
        ? nextKm(last.odometerKm, everyKm) - currentKm
        : null
    const dueOn =
      everyMonths !== undefined
        ? nextDate(new Date(last.performedAt), everyMonths)
        : null
    const progress =
      dueInKm !== null && everyKm !== undefined
        ? Math.min(Math.max(1 - dueInKm / everyKm, 0), 1)
        : null
    return [{ kind, dueInKm, dueOn, progress }]
  })
