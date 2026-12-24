import type { PicoYPlacaCity } from '../model.ts'
import { cityWide, CONSULTED_ON, weekdays } from './shared.ts'

const popayanDay = [{ from: '07:00', to: '20:00' }]

export const popayan: PicoYPlacaCity = {
  id: 'popayan',
  name: 'Popayán',
  department: 'Cauca',
  mode: 'digits',
  plateDigit: 'last',
  holidays: 'free',
  confirmedFrom: '2026-07-06',
  confirmedUntil: '2026-12-31',
  untilKind: 'norm',
  consultedOn: CONSULTED_ON,
  groups: [],
  periods: [
    cityWide(
      '2026-07-06',
      '2026-12-31',
      weekdays([9, 0], [1, 2], [3, 4], [5, 6], [7, 8]),
      popayanDay
    ),
  ],
  exceptions: [
    {
      from: '2026-12-23',
      until: '2026-12-31',
      effect: 'unconfirmed',
      text: {
        es: 'Un medio local dice que se suspendió del 23 al 31 de diciembre. No encontramos el anuncio oficial.',
        en: 'A local outlet says it was suspended from December 23 to 31. We have not found the official notice.',
      },
      sourceId: 'press',
    },
  ],
  bans: [],
  notices: [],
  applies: {
    es: 'Motos de servicio particular, en la zona urbana. También prohíbe estacionar en la vía.',
    en: 'Private motorcycles, within the urban area. It also bans parking on the street.',
  },
  exempt: {
    es: 'No aplica en la variante ni en las rutas de paso que fija el decreto. Exentos los vehículos eléctricos, híbridos y a gas.',
    en: 'Does not apply on the bypass or the through routes set by the decree. Electric, hybrid and gas vehicles are exempt.',
  },
  sources: [
    {
      id: 'rule',
      title: 'Alcaldía de Popayán',
      norm: 'Decreto 20261000000355 de 2026',
      url: 'https://www.popayan.gov.co/NuestraAlcaldia/Normatividad/Decreto_20261000000355_del_09_de_enero_2026.pdf',
    },
    {
      id: 'press',
      title: 'Periódico Virtual (medio local)',
      norm: null,
      url: 'https://periodicovirtual.com/sin-pico-y-placa-en-popayan-suspenden-la-restriccion-hasta-fin-de-ano-e-inicio-del-2027/',
    },
  ],
}

export const cali: PicoYPlacaCity = {
  id: 'cali',
  name: 'Cali',
  department: 'Valle del Cauca',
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
      title: 'Alcaldía de Cali',
      norm: 'Decreto 4112.010.20.497 de 2021',
      url: 'https://www.cali.gov.co/boletines/publicaciones/190703/asi-sera-la-nueva-rotacion-del-pico-y-placa-en-cali-para-el-primer-semestre-de-2026/',
    },
  ],
}
