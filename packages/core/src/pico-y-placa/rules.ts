import { medellin } from './cities/antioquia.ts'
import { bogota } from './cities/bogota.ts'
import { bucaramanga } from './cities/bucaramanga.ts'
import { barranquilla, santaMarta } from './cities/caribbean.ts'
import {
  armenia,
  dosquebradas,
  manizales,
  pereira,
} from './cities/coffee-region.ts'
import { cucuta } from './cities/cucuta.ts'
import { pasto } from './cities/pasto.ts'
import { cali, popayan } from './cities/southwest.ts'
import type { PicoYPlacaRules } from './model.ts'

export const PICO_Y_PLACA_RULES: PicoYPlacaRules = {
  version: 2_026_122_401,
  updatedOn: '2026-12-24',
  cities: [
    armenia,
    barranquilla,
    bogota,
    bucaramanga,
    cali,
    cucuta,
    dosquebradas,
    manizales,
    medellin,
    pasto,
    pereira,
    popayan,
    santaMarta,
  ],
}
