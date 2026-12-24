import type { PicoYPlacaCity } from '../model.ts'
import { cityWide, CONSULTED_ON, weekdays } from './shared.ts'

export const medellin: PicoYPlacaCity = {
  id: 'medellin',
  name: 'Medellín',
  department: 'Antioquia',
  mode: 'digits',
  plateDigit: 'first',
  holidays: 'free',
  confirmedFrom: '2026-08-03',
  confirmedUntil: '2027-01-31',
  untilKind: 'review',
  consultedOn: CONSULTED_ON,
  groups: [],
  periods: [
    cityWide(
      '2026-08-03',
      '2027-01-31',
      weekdays([5, 6, 7, 8], [1, 2, 3, 4], [0, 1, 2], [3, 4, 5, 6], [7, 8, 9]),
      [{ from: '05:00', to: '20:00' }]
    ),
  ],
  exceptions: [
    {
      from: '2026-12-23',
      until: '2027-01-11',
      effect: 'free',
      text: {
        es: 'Suspendido del 23 de diciembre al 11 de enero, según anunció el alcalde. Vuelve el martes 12 de enero.',
        en: 'Suspended from December 23 to January 11, as announced by the mayor. It returns on Tuesday, January 12.',
      },
      sourceId: 'suspension',
    },
  ],
  bans: [],
  notices: [],
  applies: {
    es: 'Motos particulares de dos y cuatro tiempos.',
    en: 'Private motorcycles, two and four stroke.',
  },
  exempt: {
    es: 'No aplica en los corregimientos, el Sistema Vial del Río (Autopista Sur y Avenida Regional), Las Palmas, la vía a Occidente por La Iguaná ni los accesos a terminales y al aeropuerto. Exentas las motos eléctricas, híbridas o a gas que figuren así en el RUNT.',
    en: 'Does not apply in the rural districts, the river road system (Autopista Sur and Avenida Regional), Las Palmas, the western road through La Iguaná, or the accesses to bus terminals and the airport. Electric, hybrid and gas motorcycles registered as such in the RUNT are exempt.',
  },
  sources: [
    {
      id: 'rule',
      title: 'Alcaldía de Medellín',
      norm: 'Decreto 1490 de 2026',
      url: 'https://www.medellin.gov.co/es/wp-content/uploads/2022/07/Decreto-1490-de-2026.pdf',
    },
    {
      id: 'today',
      title: 'Secretaría de Movilidad de Medellín: pico y placa hoy',
      norm: null,
      url: 'https://www.medellin.gov.co/es/secretaria-de-movilidad/pico-y-placa-medellin-hoy/',
    },
    {
      id: 'suspension',
      title: 'Anuncio del alcalde de Medellín en X',
      norm: null,
      url: 'https://x.com/FicoGutierrez/status/2134647108175048751',
    },
  ],
}
