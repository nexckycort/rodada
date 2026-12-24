import type { PicoYPlacaCity } from '../model.ts'
import { cityWide, CONSULTED_ON, weekdays } from './shared.ts'

const pairs = weekdays([0, 1], [2, 3], [4, 5], [6, 7], [8, 9])

const day = [{ from: '06:00', to: '20:00' }]

export const pereira: PicoYPlacaCity = {
  id: 'pereira',
  name: 'Pereira',
  department: 'Risaralda',
  mode: 'digits',
  plateDigit: 'first',
  holidays: 'unconfirmed',
  confirmedFrom: '2026-09-28',
  confirmedUntil: '2027-01-31',
  untilKind: 'review',
  consultedOn: CONSULTED_ON,
  groups: [],
  periods: [cityWide('2026-09-28', '2027-01-31', pairs, day)],
  exceptions: [],
  bans: [],
  notices: [],
  applies: {
    es: 'Motos, mototriciclos, tricimotos y ciclomotores de dos o cuatro tiempos.',
    en: 'Motorcycles, motor tricycles and mopeds, two or four stroke.',
  },
  exempt: null,
  sources: [
    {
      id: 'rule',
      title: 'Alcaldía de Pereira: vuelve el esquema habitual',
      norm: 'Decreto 540 de 2024',
      url: 'https://www.pereira.gov.co/publicaciones/11346/pereira-retorna-al-esquema-habitual-de-pico-y-placa-tras-las-medidas-adoptadas-por-la-emergencia/',
    },
    {
      id: 'hours',
      title: 'Alcaldía de Pereira: horario y excepciones',
      norm: 'Decreto 540 de 2024',
      url: 'https://www.pereira.gov.co/publicaciones/9061/medida-de-pico-y-placa-en-pereira-se-mantiene-sin-modificaciones/',
    },
  ],
}

export const dosquebradas: PicoYPlacaCity = {
  id: 'dosquebradas',
  name: 'Dosquebradas',
  department: 'Risaralda',
  mode: 'digits',
  plateDigit: 'first',
  holidays: 'unconfirmed',
  confirmedFrom: '2026-09-28',
  confirmedUntil: '2027-01-31',
  untilKind: 'review',
  consultedOn: CONSULTED_ON,
  groups: [],
  periods: [cityWide('2026-09-28', '2027-01-31', pairs, day)],
  exceptions: [],
  bans: [],
  notices: [],
  applies: { es: 'Motocicletas.', en: 'Motorcycles.' },
  exempt: null,
  sources: [
    {
      id: 'rule',
      title: 'Alcaldía de Dosquebradas: vuelve el pico y placa tradicional',
      norm: null,
      url: 'https://www.dosquebradas.gov.co/web/dosquebradas/ciudad/sala-de-prensa/noticias/303-vigencia-2026/10128-dosquebradas-retoma-desde-este-lunes-el-pico-y-placa-tradicional',
    },
  ],
}

export const armenia: PicoYPlacaCity = {
  id: 'armenia',
  name: 'Armenia',
  department: 'Quindío',
  mode: 'digits',
  plateDigit: 'last',
  holidays: 'unconfirmed',
  confirmedFrom: '2026-12-24',
  confirmedUntil: '2026-12-28',
  untilKind: 'review',
  consultedOn: CONSULTED_ON,
  groups: [],
  periods: [
    cityWide(
      '2026-12-24',
      '2026-12-28',
      weekdays([5, 6], [7, 8], [9, 0], [1, 2], [3, 4]),
      [{ from: '07:00', to: '19:00' }]
    ),
  ],
  exceptions: [],
  bans: [],
  notices: [],
  applies: {
    es: 'Motos, motocarros, mototriciclos y cuatrimotos, en el perímetro urbano.',
    en: 'Motorcycles, motor tricycles and quads, within the urban area.',
  },
  exempt: null,
  sources: [
    {
      id: 'rule',
      title: 'Alcaldía de Armenia: pico y placa del lunes 28 de diciembre',
      norm: null,
      url: 'https://www.armenia.gov.co/este-es-el-pico-y-placa-para-el-lunes-28-de-diciembre',
    },
    {
      id: 'decree',
      title: 'Alcaldía de Armenia: prórroga por seis meses',
      norm: 'Decreto 135 de 2026',
      url: 'https://www.armenia.gov.co/se-extiende-por-6-meses-medida-de-pico-y-placa-para-mitigar-impactos-de-obras-y-mejorar-la-movilidad',
    },
  ],
}

export const manizales: PicoYPlacaCity = {
  id: 'manizales',
  name: 'Manizales',
  department: 'Caldas',
  mode: 'exempt',
  plateDigit: null,
  holidays: 'free',
  confirmedFrom: '2026-11-03',
  confirmedUntil: '2026-11-30',
  untilKind: 'norm',
  consultedOn: CONSULTED_ON,
  groups: [],
  periods: [],
  exceptions: [],
  bans: [],
  notices: [],
  applies: {
    es: 'El Decreto 0357 de 2026 exceptuaba las motos hasta el 30 de noviembre. No encontramos la norma siguiente.',
    en: 'Decreto 0357 of 2026 exempted motorcycles until November 30. We have not found the rule that follows it.',
  },
  exempt: null,
  sources: [
    {
      id: 'rule',
      title: 'Alcaldía de Manizales',
      norm: 'Decreto 0357 de 2026',
      url: 'https://centrodeinformacion.manizales.gov.co/como-funciona-el-pico-y-placa-en-manizales-durante-noviembre-de-2026/',
    },
  ],
}
