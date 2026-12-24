import type { PicoYPlacaCity } from '../model.ts'
import {
  cityWide,
  CONSULTED_ON,
  saturday,
  WEEKDAYS,
  weekdays,
} from './shared.ts'

const morning = [{ from: '09:00', to: '13:00' }]

export const bucaramanga: PicoYPlacaCity = {
  id: 'bucaramanga',
  name: 'Bucaramanga',
  department: 'Santander',
  mode: 'digits',
  plateDigit: 'last',
  holidays: 'free',
  confirmedFrom: '2026-12-01',
  confirmedUntil: '2026-12-31',
  untilKind: 'norm',
  consultedOn: CONSULTED_ON,
  groups: [],
  periods: [
    cityWide(
      '2026-12-01',
      '2026-12-31',
      weekdays([5, 6], [7, 8], [9, 0], [1, 2], [3, 4]),
      [{ from: '06:00', to: '20:00' }]
    ),
    saturday('2026-12-05', [5, 6], morning),
    saturday('2026-12-12', [7, 8], morning),
    saturday('2026-12-19', [9, 0], morning),
    saturday('2026-12-26', [1, 2], morning),
  ],
  exceptions: [
    {
      from: '2026-12-28',
      until: '2026-12-31',
      effect: 'free',
      text: {
        es: 'Suspendido del 28 al 31 de diciembre. Tránsito anunció que vuelve el martes 12 de enero.',
        en: 'Suspended from December 28 to 31. The transit office announced it returns on Tuesday, January 12.',
      },
      sourceId: 'suspension',
    },
  ],
  bans: [],
  notices: [
    {
      kind: 'night',
      from: '2026-03-20',
      until: '2026-12-31',
      days: [0, 4, 5, 6],
      onHolidays: true,
      text: {
        es: 'Motos prohibidas de 12:00 a. m. a 4:00 a. m. de viernes a lunes y en festivos.',
        en: 'Motorcycles banned from 12:00 a.m. to 4:00 a.m. Friday to Monday and on holidays.',
      },
      sourceId: 'night',
    },
    {
      kind: 'zone',
      from: '2026-01-26',
      until: '2026-12-31',
      days: WEEKDAYS,
      onHolidays: false,
      text: {
        es: 'Carrera 33 sin motos de 6 a 9 a. m. y de 5 a 8 p. m., de lunes a viernes: de la Quebrada Seca a la calle 55 hacia el sur, y de la calle 56 a la Quebrada Seca hacia el norte.',
        en: 'No motorcycles on Carrera 33 from 6 to 9 a.m. and 5 to 8 p.m., Monday to Friday: Quebrada Seca to Calle 55 southbound, and Calle 56 to Quebrada Seca northbound.',
      },
      sourceId: 'corridors',
    },
    {
      kind: 'passenger',
      from: '2026-01-26',
      until: '2026-12-31',
      days: WEEKDAYS,
      onHolidays: false,
      text: {
        es: 'Sin parrillero en la calle 36 entre carreras 15 y 19, de 6 a 8 a. m. y de 6 a 8 p. m., de lunes a viernes.',
        en: 'No passenger on Calle 36 between Carreras 15 and 19, from 6 to 8 a.m. and 6 to 8 p.m., Monday to Friday.',
      },
      sourceId: 'corridors',
    },
  ],
  applies: {
    es: 'Motos: cuenta el último número, sin tener en cuenta la letra final.',
    en: 'Motorcycles: the last number counts, ignoring the final letter.',
  },
  exempt: {
    es: 'Exentos los vehículos eléctricos, los híbridos y los de gas natural desde modelo 2019.',
    en: 'Electric, hybrid and natural gas vehicles from model year 2019 are exempt.',
  },
  sources: [
    {
      id: 'rule',
      title: 'Dirección de Tránsito de Bucaramanga',
      norm: 'Resolución 854 de 2025',
      url: 'https://transitobucaramanga.gov.co/consulta_resoluciones_DTB/uploads/RESOLUCION-854-2025-PICOYPLACA.pdf',
    },
    {
      id: 'today',
      title: 'Tránsito de Bucaramanga: rotación vigente',
      norm: null,
      url: 'https://transitobucaramanga.gov.co/dtb/atencion-y-servicios-a-la-ciudadania/pico-y-placa',
    },
    {
      id: 'suspension',
      title: 'Tránsito de Bucaramanga: suspensión de fin de año',
      norm: 'Resolución 804 de 2026',
      url: 'https://transitobucaramanga.gov.co/consulta_resoluciones_DTB/uploads/RESOLUCION-804-2026.pdf',
    },
    {
      id: 'night',
      title: 'Tránsito de Bucaramanga: restricción nocturna de motos',
      norm: 'Resolución 152 de 2026',
      url: 'https://transitobucaramanga.gov.co/dtb/archivos/12147',
    },
    {
      id: 'corridors',
      title: 'Tránsito de Bucaramanga: carrera 33 y calle 36',
      norm: 'Resolución 063 de 2026',
      url: 'https://transitobucaramanga.gov.co/dtb/archivos/11995',
    },
  ],
}
