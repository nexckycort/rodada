import { type Bike, toLiters } from '@rodada/core'
import { formatNumber } from '../i18n/format'
import { locale, strings } from '../i18n/strings'

export const consumptionText = (kmPerLiter: number | null, bike: Bike) =>
  kmPerLiter === null
    ? strings.garage.noData
    : `${formatNumber(kmPerLiter * toLiters(1, bike.fuelUnit), locale, 1)} km/${bike.fuelUnit === 'gallon' ? 'gal' : 'L'}`
