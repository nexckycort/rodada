import type {
  DocumentEntry,
  ExpenseEntry,
  FuelEntry,
  GarageData,
  PlanEntry,
  ServiceEntry,
} from '@rodada/contracts'
import type { GarageRecord } from '../storage/rows'

export type Service = GarageRecord<ServiceEntry>
export type Fuel = GarageRecord<FuelEntry>
export type Expense = GarageRecord<ExpenseEntry>
export type Document = GarageRecord<DocumentEntry>
export type Plan = GarageRecord<PlanEntry>

export type Garage = {
  readonly services: readonly Service[]
  readonly fuel: readonly Fuel[]
  readonly expenses: readonly Expense[]
  readonly documents: readonly Document[]
  readonly plans: readonly Plan[]
}

const isOf =
  <Type extends GarageData['type']>(type: Type) =>
  (
    record: GarageRecord
  ): record is GarageRecord<Extract<GarageData, { type: Type }>> =>
    record.data.type === type

export const groupGarage = (records: readonly GarageRecord[]): Garage => ({
  services: records
    .filter(isOf('service'))
    .sort((a, b) => b.data.performedAt - a.data.performedAt),
  fuel: records
    .filter(isOf('fuel'))
    .sort((a, b) => b.data.filledAt - a.data.filledAt),
  expenses: records
    .filter(isOf('expense'))
    .sort((a, b) => b.data.spentAt - a.data.spentAt),
  documents: records
    .filter(isOf('document'))
    .sort((a, b) => b.data.expiresOn.localeCompare(a.data.expiresOn)),
  plans: records.filter(isOf('plan')).sort((a, b) => b.editedAt - a.editedAt),
})
