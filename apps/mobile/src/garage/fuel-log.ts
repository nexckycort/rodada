import type { Money } from '@rodada/core'
import type { Fuel } from './records'

export type FuelStep = {
  readonly fill: Fuel
  readonly kmPerLiter: number | null
  readonly costPerKm: Money | null
}

export type FuelLog = {
  readonly steps: readonly FuelStep[]
  readonly kmPerLiter: number | null
  readonly costPerKm: Money | null
}

type Tank = {
  readonly km: number
  readonly liters: number
  readonly cost: Money | null
}

export const fuelLog = (fills: readonly Fuel[]): FuelLog => {
  const ordered = [...fills].sort((a, b) => a.data.filledAt - b.data.filledAt)
  const tanks = ordered.map((fill, index) => tankClosedBy(ordered, fill, index))
  const closed = tanks.filter((tank) => tank !== null)
  return {
    steps: ordered
      .map((fill, index) => ({ fill, ...consumption([tanks[index] ?? null]) }))
      .reverse(),
    ...consumption(closed),
  }
}

const tankClosedBy = (
  ordered: readonly Fuel[],
  fill: Fuel,
  index: number
): Tank | null => {
  if (!fill.data.fullTank || fill.data.odometerKm === null) return null
  const start = ordered.findLastIndex(
    (previous, position) =>
      position < index &&
      previous.data.fullTank &&
      previous.data.odometerKm !== null
  )
  const from = ordered[start]?.data.odometerKm ?? null
  if (from === null || fill.data.odometerKm <= from) return null
  const poured = ordered.slice(start + 1, index + 1)
  if (poured.some((entry) => entry.data.missedPrevious)) return null
  return {
    km: fill.data.odometerKm - from,
    liters: poured.reduce((sum, entry) => sum + entry.data.liters, 0),
    cost: sumMoney(poured.map((entry) => entry.data.total)),
  }
}

const consumption = (tanks: readonly (Tank | null)[]) => {
  const known = tanks.filter((tank) => tank !== null)
  const km = known.reduce((sum, tank) => sum + tank.km, 0)
  const liters = known.reduce((sum, tank) => sum + tank.liters, 0)
  const cost = sumMoney(known.map((tank) => tank.cost))
  return {
    kmPerLiter: liters > 0 ? km / liters : null,
    costPerKm:
      cost === null || km <= 0
        ? null
        : { amount: cost.amount / km, currency: cost.currency },
  }
}

const sumMoney = (values: readonly (Money | null)[]): Money | null => {
  const [first, ...rest] = values
  if (first === undefined || first === null) return null
  return rest.some((value) => value?.currency !== first.currency)
    ? null
    : {
        amount: values.reduce((sum, value) => sum + (value?.amount ?? 0), 0),
        currency: first.currency,
      }
}
