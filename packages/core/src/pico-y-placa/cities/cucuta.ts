import type { PicoYPlacaCity } from '../model.ts'
import { CONSULTED_ON, weekdays } from './shared.ts'

const week = weekdays([1, 2], [3, 4], [5, 6], [7, 8], [9, 0])

const from = '2026-12-24'

const until = '2027-01-31'

export const cucuta: PicoYPlacaCity = {
  id: 'cucuta',
  name: 'Cúcuta',
  department: 'Norte de Santander',
  mode: 'digits',
  plateDigit: 'last',
  holidays: 'free',
  confirmedFrom: from,
  confirmedUntil: until,
  untilKind: 'review',
  consultedOn: CONSULTED_ON,
  groups: [
    {
      id: 'local',
      name: {
        es: 'Cúcuta, Los Patios, Villa del Rosario o El Zulia',
        en: 'Cúcuta, Los Patios, Villa del Rosario or El Zulia',
      },
    },
    { id: 'outside', name: { es: 'Otro lugar', en: 'Somewhere else' } },
  ],
  periods: [
    {
      from,
      until,
      week,
      hours: [
        { from: '07:00', to: '08:30' },
        { from: '11:30', to: '14:30' },
        { from: '17:30', to: '19:30' },
      ],
      group: 'local',
      area: {
        es: 'Matriculada en el área: solo dentro del centro, entre Diagonal Santander, avenida 8, calle 1, avenida 10, calle 17 y avenida 0. Por esas vías sí se puede.',
        en: 'Registered in the area: only inside downtown, between Diagonal Santander, Avenida 8, Calle 1, Avenida 10, Calle 17 and Avenida 0. Those roads themselves are allowed.',
      },
    },
    {
      from,
      until,
      week,
      hours: [{ from: '07:00', to: '20:00' }],
      group: 'outside',
      area: {
        es: 'Matriculada en otro lugar: dentro de los anillos viales.',
        en: 'Registered elsewhere: inside the ring roads.',
      },
    },
  ],
  exceptions: [],
  bans: [],
  notices: [],
  applies: {
    es: 'Motos particulares. El horario y la zona cambian según dónde esté matriculada.',
    en: 'Private motorcycles. Hours and area depend on where it is registered.',
  },
  exempt: {
    es: 'Exentos los vehículos eléctricos y los híbridos de fábrica con placa nacional.',
    en: 'Electric and factory hybrid vehicles with Colombian plates are exempt.',
  },
  sources: [
    {
      id: 'rule',
      title: 'Alcaldía de Cúcuta',
      norm: 'Decreto 0212 de 2024',
      url: 'https://cucuta.gov.co/wp-content/uploads/2024/04/DTO.-0212-2024.pdf',
    },
    {
      id: 'today',
      title: 'Alcaldía de Cúcuta: pico y placa de hoy',
      norm: null,
      url: 'https://cucuta.gov.co/',
    },
  ],
}
