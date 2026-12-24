import { type Bike, type FuelUnit, fromLiters, toLiters } from '@rodada/core'
import {
  defaultCurrency,
  defaultFuelUnit,
  parseAmount,
  parseDecimal,
} from '../i18n/format'

export type BikeFields = {
  readonly name: string
  readonly brand: string
  readonly model: string
  readonly cc: string
  readonly odometer: string
  readonly plate: string
  readonly year: string
  readonly tank: string
  readonly fuelUnit: FuelUnit
  readonly efficiency: string
  readonly price: string
  readonly currency: string
}

export const emptyBikeFields = (region: string | null): BikeFields => ({
  name: '',
  brand: '',
  model: '',
  cc: '',
  odometer: '',
  plate: '',
  year: '',
  tank: '',
  fuelUnit: defaultFuelUnit(region),
  efficiency: '',
  price: '',
  currency: defaultCurrency(region),
})

export const bikeFields = (bike: Bike, region: string | null): BikeFields => {
  const litersPerUnit = toLiters(1, bike.fuelUnit)
  return {
    name: bike.name,
    brand: bike.brand ?? '',
    model: bike.model ?? '',
    cc: numberText(bike.cc),
    odometer: String(Math.round(bike.odometerKm)),
    plate: bike.plate ?? '',
    year: numberText(bike.year),
    tank: numberText(bike.tankLiters, 1 / litersPerUnit),
    fuelUnit: bike.fuelUnit,
    efficiency: numberText(bike.kmPerLiter, litersPerUnit),
    price: numberText(bike.fuelPricePerLiter?.amount, litersPerUnit),
    currency: bike.fuelPricePerLiter?.currency ?? defaultCurrency(region),
  }
}

export const bikeFromFields = (id: string, fields: BikeFields): Bike => {
  const litersPerUnit = toLiters(1, fields.fuelUnit)
  const efficiency = parseDecimal(fields.efficiency)
  const price = parseAmount(fields.price)
  const tank = parseDecimal(fields.tank)
  return {
    id,
    name: fields.name.trim(),
    brand: fields.brand.trim() || null,
    model: fields.model.trim() || null,
    cc: parseDecimal(fields.cc),
    odometerKm: parseAmount(fields.odometer) ?? 0,
    kmPerLiter: efficiency === null ? null : efficiency / litersPerUnit,
    fuelPricePerLiter:
      price === null
        ? null
        : {
            amount: price * fromLiters(1, fields.fuelUnit),
            currency: fields.currency,
          },
    fuelUnit: fields.fuelUnit,
    plate: fields.plate.replace(/[^A-Za-z\d]/g, '').toUpperCase() || null,
    year: parseYear(fields.year),
    tankLiters: tank === null ? null : toLiters(tank, fields.fuelUnit),
  }
}

const numberText = (value: number | null | undefined, factor = 1) =>
  value ? String(Math.round(value * factor * 100) / 100) : ''

const parseYear = (text: string) => {
  const year = parseDecimal(text)
  return year !== null && Number.isInteger(year) && year >= 1900 && year <= 2100
    ? year
    : null
}
