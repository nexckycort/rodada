import type { PicoYPlacaCity } from '../model.ts'
import { CONSULTED_ON } from './shared.ts'

export const bogota: PicoYPlacaCity = {
  id: 'bogota',
  name: 'Bogotá',
  department: 'Bogotá D. C.',
  mode: 'exempt',
  plateDigit: null,
  holidays: 'free',
  confirmedFrom: CONSULTED_ON,
  confirmedUntil: '2027-01-31',
  untilKind: 'review',
  consultedOn: CONSULTED_ON,
  groups: [],
  periods: [],
  exceptions: [],
  bans: [],
  notices: [],
  applies: {
    es: 'Las motocicletas están exceptuadas del pico y placa.',
    en: 'Motorcycles are exempt from pico y placa.',
  },
  exempt: null,
  sources: [
    {
      id: 'rule',
      title: 'Secretaría Distrital de Movilidad de Bogotá',
      norm: 'Decreto 003 de 2023',
      url: 'https://www.movilidadbogota.gov.co/abece-del-pico-y-placa-en-bogota',
    },
  ],
}
