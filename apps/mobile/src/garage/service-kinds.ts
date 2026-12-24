export type ServiceInterval = {
  readonly everyKm: number | null
  readonly everyMonths: number | null
}

export type ServiceDefault = ServiceInterval & { readonly enabled: boolean }

export const SERVICE_KINDS = [
  'oil',
  'oil-filter',
  'air-filter',
  'chain-lube',
  'chain',
  'tire-pressure',
  'tire-front',
  'tire-rear',
  'brake-pads',
  'brake-fluid',
  'coolant',
  'spark-plug',
  'battery',
  'valves',
  'general-inspection',
  'wash',
  'other',
] as const

export type ServiceKind = (typeof SERVICE_KINDS)[number]

const every = (
  everyKm: number | null,
  everyMonths: number | null,
  enabled = true
): ServiceDefault => ({ everyKm, everyMonths, enabled })

export const SERVICE_DEFAULTS: Record<ServiceKind, ServiceDefault | null> = {
  oil: every(3000, 6),
  'oil-filter': every(6000, 12, false),
  'air-filter': every(10_000, 12),
  'chain-lube': every(600, 1),
  chain: every(20_000, null),
  'tire-pressure': every(null, 1, false),
  'tire-front': every(15_000, 60),
  'tire-rear': every(10_000, 60),
  'brake-pads': every(10_000, 12),
  'brake-fluid': every(null, 24),
  coolant: every(20_000, 24, false),
  'spark-plug': every(12_000, 24),
  battery: every(null, 24),
  valves: every(20_000, null, false),
  'general-inspection': every(6000, 6),
  wash: null,
  other: null,
}

const LEGACY_KINDS: Record<string, readonly ServiceKind[]> = {
  tires: ['tire-front', 'tire-rear'],
}

export const coversKind = (done: string, kind: string) =>
  done === kind || (LEGACY_KINDS[done] ?? []).some((known) => known === kind)

export const isServiceKind = (kind: string): kind is ServiceKind =>
  SERVICE_KINDS.some((known) => known === kind)

const CUSTOM = 'custom:'

export const customKind = (id: string) => `${CUSTOM}${id}`

export const isCustomKind = (kind: string) => kind.startsWith(CUSTOM)
