import type { Bike, FuelEstimate, FuelUnit } from './model.ts'

export const LITERS_PER_US_GALLON = 3.785411784

export const estimateFuel = (
  distanceM: number,
  bike: Bike
): FuelEstimate | null => {
  if (bike.kmPerLiter === null || bike.kmPerLiter <= 0) return null
  const liters = Math.max(0, distanceM) / 1000 / bike.kmPerLiter
  return {
    liters,
    cost:
      bike.fuelPricePerLiter === null
        ? null
        : {
            amount: liters * bike.fuelPricePerLiter.amount,
            currency: bike.fuelPricePerLiter.currency,
          },
  }
}

export const toLiters = (value: number, unit: FuelUnit) =>
  unit === 'gallon' ? value * LITERS_PER_US_GALLON : value

export const fromLiters = (liters: number, unit: FuelUnit) =>
  unit === 'gallon' ? liters / LITERS_PER_US_GALLON : liters
