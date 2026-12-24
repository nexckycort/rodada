import type { PicoYPlacaCity } from '../model.ts'
import { CONSULTED_ON, EVERY_DAY } from './shared.ts'

const from = '2026-11-01'

const until = '2027-10-31'

export const barranquilla: PicoYPlacaCity = {
  id: 'barranquilla',
  name: 'Barranquilla',
  department: 'Atlántico',
  mode: 'other',
  plateDigit: null,
  holidays: 'applies',
  confirmedFrom: from,
  confirmedUntil: until,
  untilKind: 'norm',
  consultedOn: CONSULTED_ON,
  groups: [],
  periods: [],
  exceptions: [],
  bans: [],
  notices: [
    {
      kind: 'night',
      from,
      until,
      days: EVERY_DAY,
      onHolidays: true,
      text: {
        es: 'De 11:00 p. m. a 5:00 a. m. solo puede conducir la moto su propietario, con la licencia de tránsito.',
        en: 'From 11:00 p.m. to 5:00 a.m. only the owner may ride the motorcycle, carrying its registration card.',
      },
      sourceId: 'rule',
    },
    {
      kind: 'zone',
      from,
      until,
      days: EVERY_DAY,
      onHolidays: true,
      text: {
        es: 'Motos prohibidas en el centro, entre la calle 30, la carrera 38, la calle 45 y la carrera 46. El decreto permite algunos tramos y permisos.',
        en: 'Motorcycles banned downtown, between Calle 30, Carrera 38, Calle 45 and Carrera 46. The decree allows some stretches and permits.',
      },
      sourceId: 'rule',
    },
    {
      kind: 'zone',
      from,
      until,
      days: EVERY_DAY,
      onHolidays: true,
      text: {
        es: 'Motos prohibidas en las vías de Transmetro (calle 45 entre avenida Las Torres y carrera 46; carrera 46 entre calles 30 y 74) y en tramos del Corredor Portuario, con excepciones.',
        en: 'Motorcycles banned on Transmetro roads (Calle 45 between Avenida Las Torres and Carrera 46; Carrera 46 between Calles 30 and 74) and on stretches of the Corredor Portuario, with exceptions.',
      },
      sourceId: 'rule',
    },
    {
      kind: 'passenger',
      from,
      until,
      days: EVERY_DAY,
      onHolidays: true,
      text: {
        es: 'De noche, el propietario solo puede llevar acompañantes inscritos ante la Secretaría de Tránsito.',
        en: 'At night, the owner may only carry passengers registered with the transit office.',
      },
      sourceId: 'rule',
    },
  ],
  applies: {
    es: 'El decreto de motos restringe horarios y zonas. No menciona dígitos de placa.',
    en: 'The motorcycle decree restricts hours and areas. It does not mention plate digits.',
  },
  exempt: null,
  sources: [
    {
      id: 'rule',
      title: 'Alcaldía de Barranquilla, Gaceta 1329-2',
      norm: 'Decreto 1610 de 2026',
      url: 'https://barranquilla.gov.co/documento/gaceta-no-1329-2/?version=1',
    },
  ],
}

export const santaMarta: PicoYPlacaCity = {
  id: 'santa-marta',
  name: 'Santa Marta',
  department: 'Magdalena',
  mode: 'digits',
  plateDigit: 'last',
  holidays: 'free',
  confirmedFrom: '2025-10-29',
  confirmedUntil: '2026-10-29',
  untilKind: 'norm',
  consultedOn: CONSULTED_ON,
  groups: [],
  periods: [],
  exceptions: [],
  bans: [],
  notices: [],
  applies: {
    es: 'El Decreto 453 de 2025 restringía las motos por un año y ya venció. No encontramos prórroga.',
    en: 'Decreto 453 of 2025 restricted motorcycles for one year and has expired. We have not found an extension.',
  },
  exempt: null,
  sources: [
    {
      id: 'rule',
      title: 'Alcaldía de Santa Marta',
      norm: 'Decreto 453 de 2025',
      url: 'https://www.santamarta.gov.co/documentos/decreto-no-453-de-29-octubre-2025',
    },
  ],
}
