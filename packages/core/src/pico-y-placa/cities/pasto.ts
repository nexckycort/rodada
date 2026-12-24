import { addDays } from '../calendar.ts'
import type { DigitWeek, PicoYPlacaCity } from '../model.ts'
import { cityWide, CONSULTED_ON, EVERY_DAY, WEEKDAYS } from './shared.ts'

const FIRST_MONDAY = '2026-12-21'

const FIRST_CYCLE = 2

const FIRST_SATURDAY = '2027-01-16'

const WEEKS = 13

const PAIRS = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [8, 9],
]

const pair = (index: number) => PAIRS[index % PAIRS.length] ?? []

const cycle = (start: number, withSaturday: boolean): DigitWeek => [
  ...WEEKDAYS.map((day) => pair(start + day)),
  withSaturday ? pair(start) : [],
  [],
]

const periods = Array.from({ length: WEEKS }, (_, week) => {
  const monday = addDays(FIRST_MONDAY, week * 7)
  return cityWide(
    monday,
    addDays(monday, 6),
    cycle(FIRST_CYCLE + week, addDays(monday, 5) >= FIRST_SATURDAY),
    [{ from: '07:30', to: '19:00' }]
  )
})

const list = 'https://www.pasto.gov.co/index.php/decretos-2026'

export const pasto: PicoYPlacaCity = {
  id: 'pasto',
  name: 'Pasto',
  department: 'Nariño',
  mode: 'digits',
  plateDigit: 'last',
  holidays: 'free',
  confirmedFrom: FIRST_MONDAY,
  confirmedUntil: '2027-03-20',
  untilKind: 'norm',
  consultedOn: CONSULTED_ON,
  groups: [],
  periods,
  exceptions: [],
  bans: [
    {
      from: '2026-12-24T19:00',
      until: '2026-12-26T04:00',
      text: {
        es: 'Todas las motos prohibidas desde el 24 de diciembre a las 7:00 p. m. hasta el 26 a las 4:00 a. m.',
        en: 'All motorcycles banned from December 24 at 7:00 p.m. to December 26 at 4:00 a.m.',
      },
      sourceId: 'season',
    },
    {
      from: '2026-12-28T07:00',
      until: '2026-12-28T14:00',
      text: {
        es: 'Día sin carro y sin moto: 28 de diciembre de 7:00 a. m. a 2:00 p. m.',
        en: 'No car and no motorcycle day: December 28, 7:00 a.m. to 2:00 p.m.',
      },
      sourceId: 'car-free',
    },
    {
      from: '2026-12-31T19:00',
      until: '2027-01-02T04:00',
      text: {
        es: 'Todas las motos prohibidas desde el 31 de diciembre a las 7:00 p. m. hasta el 2 de enero a las 4:00 a. m.',
        en: 'All motorcycles banned from December 31 at 7:00 p.m. to January 2 at 4:00 a.m.',
      },
      sourceId: 'season',
    },
    {
      from: '2027-01-04T06:00',
      until: '2027-01-07T04:00',
      text: {
        es: 'Todas las motos prohibidas desde el 4 de enero a las 6:00 a. m. hasta el 7 a las 4:00 a. m.',
        en: 'All motorcycles banned from January 4 at 6:00 a.m. to January 7 at 4:00 a.m.',
      },
      sourceId: 'season',
    },
  ],
  notices: [
    {
      kind: 'night',
      from: '2026-10-05',
      until: '2027-10-04',
      days: EVERY_DAY,
      onHolidays: true,
      text: {
        es: 'Motos prohibidas todos los días de 11:00 p. m. a 4:00 a. m.',
        en: 'Motorcycles banned every day from 11:00 p.m. to 4:00 a.m.',
      },
      sourceId: 'passenger',
    },
    {
      kind: 'passenger',
      from: '2026-10-05',
      until: '2027-10-04',
      days: EVERY_DAY,
      onHolidays: true,
      text: {
        es: 'Prohibido llevar parrillero hombre mayor de 14 años, todo el día y en toda la ciudad.',
        en: 'Male passengers over 14 are banned all day, across the city.',
      },
      sourceId: 'passenger',
    },
    {
      kind: 'passenger',
      from: '2026-10-05',
      until: '2027-10-04',
      days: WEEKDAYS,
      onHolidays: true,
      text: {
        es: 'Sin ningún acompañante en la zona central de 7:30 a. m. a 7:00 p. m., de lunes a viernes.',
        en: 'No passenger at all downtown from 7:30 a.m. to 7:00 p.m., Monday to Friday.',
      },
      sourceId: 'passenger',
    },
  ],
  applies: {
    es: 'El decreto habla de «vehículos automotores» y no exceptúa las motos. Los dígitos rotan cada semana.',
    en: 'The decree covers “motor vehicles” and does not exempt motorcycles. The digits rotate every week.',
  },
  exempt: {
    es: 'Exentos los vehículos eléctricos, híbridos y a gas.',
    en: 'Electric, hybrid and gas vehicles are exempt.',
  },
  sources: [
    {
      id: 'rule',
      title: 'Alcaldía de Pasto',
      norm: 'Decretos 0243 y 0247 de 2026',
      url: list,
    },
    {
      id: 'season',
      title: 'Alcaldía de Pasto: temporada de fin de año y carnaval',
      norm: 'Decreto 0249 de 2026',
      url: list,
    },
    {
      id: 'car-free',
      title: 'Alcaldía de Pasto: día sin carro y sin moto',
      norm: 'Decreto 0084 de 2026',
      url: list,
    },
    {
      id: 'passenger',
      title: 'Alcaldía de Pasto: motos y acompañantes',
      norm: 'Decreto 0184 de 2026',
      url: list,
    },
  ],
}
