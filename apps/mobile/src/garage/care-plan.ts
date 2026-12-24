import { addMonths, DAY_MS, daysBetween } from './days'
import type { Garage, Plan, Service } from './records'
import {
  SERVICE_DEFAULTS,
  SERVICE_KINDS,
  type ServiceInterval,
  servicedKinds,
} from './service-kinds'

export type CareStatus = 'unknown' | 'ok' | 'soon' | 'due'

export type CareInterval = ServiceInterval & {
  readonly kind: string
  readonly name: string | null
  readonly enabled: boolean
  readonly planId: string | null
}

export type CareItem = CareInterval & {
  readonly last: Service | null
  readonly dueInKm: number | null
  readonly dueInDays: number | null
  readonly progress: number
  readonly status: CareStatus
}

const SOON_PROGRESS = 0.85

export const careIntervals = (
  plans: readonly Plan[]
): readonly CareInterval[] => {
  const latest = new Map(
    [...plans].reverse().map((plan) => [plan.data.kind, plan] as const)
  )
  const defaults = SERVICE_KINDS.flatMap((kind) => {
    const interval = SERVICE_DEFAULTS[kind]
    return interval === null || latest.has(kind)
      ? []
      : [{ kind, name: null, planId: null, ...interval }]
  })
  const edited = [...latest.values()].map((plan) => ({
    kind: plan.data.kind,
    name: plan.data.name,
    everyKm: plan.data.everyKm,
    everyMonths: plan.data.everyMonths,
    enabled: plan.data.enabled,
    planId: plan.id,
  }))
  return [...defaults, ...edited].sort((a, b) => order(a.kind) - order(b.kind))
}

const order = (kind: string) => {
  const index = SERVICE_KINDS.findIndex((known) => known === kind)
  return index === -1 ? SERVICE_KINDS.length : index
}

export const carePlan = (
  garage: Pick<Garage, 'plans' | 'services'>,
  odometerKm: number,
  today: Date
): readonly CareItem[] =>
  careIntervals(garage.plans)
    .filter((interval) => interval.enabled)
    .map((interval) => careItem(interval, garage.services, odometerKm, today))
    .sort(byUrgency)

const careItem = (
  interval: CareInterval,
  services: readonly Service[],
  odometerKm: number,
  today: Date
): CareItem => {
  const last =
    services.find((service) =>
      servicedKinds(service.data.kind).includes(interval.kind)
    ) ?? null
  const km = kmLeft(interval, last, odometerKm)
  const days = daysLeft(interval, last, today)
  const progress = Math.max(km?.progress ?? 0, days?.progress ?? 0)
  return {
    ...interval,
    last,
    dueInKm: km?.left ?? null,
    dueInDays: days?.left ?? null,
    progress,
    status: km === null && days === null ? 'unknown' : careStatus(progress),
  }
}

const kmLeft = (
  interval: CareInterval,
  last: Service | null,
  odometerKm: number
) => {
  if (interval.everyKm === null || last === null) return null
  if (last.data.odometerKm === null) return null
  const ridden = Math.max(0, odometerKm - last.data.odometerKm)
  return {
    left: Math.round(interval.everyKm - ridden),
    progress: ridden / interval.everyKm,
  }
}

const daysLeft = (
  interval: CareInterval,
  last: Service | null,
  today: Date
) => {
  if (interval.everyMonths === null || last === null) return null
  const performed = new Date(last.data.performedAt)
  const due = addMonths(performed, interval.everyMonths)
  const total = Math.max(1, daysBetween(performed, due))
  const left = daysBetween(today, due)
  return { left, progress: Math.max(0, 1 - left / total) }
}

const careStatus = (progress: number): CareStatus => {
  if (progress >= 1) return 'due'
  return progress >= SOON_PROGRESS ? 'soon' : 'ok'
}

const RANK: Record<CareStatus, number> = { due: 0, soon: 1, ok: 2, unknown: 3 }

const byUrgency = (a: CareItem, b: CareItem) =>
  RANK[a.status] - RANK[b.status] || b.progress - a.progress

export const estimatedDueDate = (
  item: Pick<CareItem, 'dueInKm' | 'dueInDays'>,
  kmPerDay: number | null,
  today: Date
) => {
  const byKm =
    item.dueInKm === null || kmPerDay === null || kmPerDay <= 0
      ? null
      : Math.max(0, Math.ceil(item.dueInKm / kmPerDay))
  const days = [byKm, item.dueInDays].filter((value) => value !== null)
  if (days.length === 0) return null
  return new Date(today.getTime() + Math.min(...days) * DAY_MS)
}
