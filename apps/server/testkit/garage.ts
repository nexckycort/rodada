import { Effect } from 'effect'
import type { TestApp } from './app.ts'

export const BIKE = {
  name: 'La Negra',
  brand: 'Yamaha',
  model: 'FZ',
  cc: 150,
  odometerKm: 12_400,
  kmPerLiter: 38,
  fuelPricePerLiter: null,
  fuelUnit: 'liter',
  plate: 'ABC12D',
  year: 2022,
  tankLiters: 13,
}

export const createBike = Effect.fn(function* (app: TestApp, token: string) {
  const id = crypto.randomUUID()
  yield* app.put(`/api/bikes/${id}`, BIKE, token)
  return id
})

export const oilChange = (
  bikeId: string,
  changes: { readonly editedAt?: number; readonly odometerKm?: number } = {}
) => ({
  bikeId,
  editedAt: changes.editedAt ?? Date.UTC(2026, 11, 1),
  data: {
    type: 'service',
    kind: 'oil',
    performedAt: Date.UTC(2026, 10, 30),
    odometerKm: changes.odometerKm ?? 12_000,
    cost: { amount: 60_000, currency: 'COP' },
    workshop: 'Taller El Pistón',
    note: null,
  },
})
