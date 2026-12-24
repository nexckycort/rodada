import type { Money } from '@rodada/core'
import { addMonths, dayAt } from './days'
import type { Document, Garage } from './records'

export type CostCategory =
  | 'fuel'
  | 'service'
  | 'document'
  | 'ride'
  | (typeof EXPENSE_CATEGORIES)[number]

export const EXPENSE_CATEGORIES = [
  'parking',
  'toll',
  'gear',
  'accessory',
  'fine',
  'insurance',
  'tax',
  'wash',
  'other',
] as const

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]

export type Cost = {
  readonly id: string
  readonly at: number
  readonly category: CostCategory
  readonly amount: Money
}

export const expenseCategory = (slug: string): ExpenseCategory =>
  EXPENSE_CATEGORIES.find((known) => known === slug) ?? 'other'

export const garageCosts = (garage: Garage): readonly Cost[] => [
  ...garage.fuel.flatMap(({ id, data }) =>
    cost(id, data.filledAt, 'fuel', data.total)
  ),
  ...garage.services.flatMap(({ id, data }) =>
    cost(id, data.performedAt, 'service', data.cost)
  ),
  ...garage.documents.flatMap((document) =>
    cost(document.id, paidAt(document), 'document', document.data.cost)
  ),
  ...garage.expenses.flatMap(({ id, data }) =>
    cost(id, data.spentAt, expenseCategory(data.category), data.amount)
  ),
]

const cost = (
  id: string,
  at: number,
  category: CostCategory,
  amount: Money | null
): readonly Cost[] =>
  amount === null || amount.amount === 0 ? [] : [{ id, at, category, amount }]

const paidAt = ({ data, editedAt }: Document) =>
  Math.min(editedAt, addMonths(dayAt(data.expiresOn, 12), -12).getTime())

const groupBy = <Key>(costs: readonly Cost[], keyOf: (cost: Cost) => Key) =>
  costs.reduce((groups, entry) => {
    const key = keyOf(entry)
    return groups.set(key, [...(groups.get(key) ?? []), entry])
  }, new Map<Key, readonly Cost[]>())

export const mainCurrency = (costs: readonly Cost[]) => {
  const totals = groupBy(costs, (entry) => entry.amount.currency)
  return [...totals].sort((a, b) => b[1].length - a[1].length)[0]?.[0] ?? null
}

export type CostMonth = {
  readonly year: number
  readonly month: number
  readonly total: number
}

export const costsByMonth = (
  costs: readonly Cost[],
  today: Date,
  months: number
): readonly CostMonth[] =>
  Array.from({ length: months }, (_, index) => {
    const start = new Date(
      today.getFullYear(),
      today.getMonth() - (months - 1 - index),
      1
    )
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1)
    return {
      year: start.getFullYear(),
      month: start.getMonth(),
      total: total(
        costs.filter(
          (entry) => entry.at >= start.getTime() && entry.at < end.getTime()
        )
      ),
    }
  })

export const costsByCategory = (costs: readonly Cost[]) =>
  [...groupBy(costs, (entry) => entry.category)]
    .map(([category, entries]) => ({ category, total: total(entries) }))
    .sort((a, b) => b.total - a.total)

export const total = (costs: readonly Cost[]) =>
  costs.reduce((sum, entry) => sum + entry.amount.amount, 0)
