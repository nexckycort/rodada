import type { SymbolViewProps } from 'expo-symbols'
import type { CostCategory } from './costs'
import { type DocumentKind, documentKind } from './documents'
import { isServiceKind, type ServiceKind } from './service-kinds'

type Icon = SymbolViewProps['name']

const WRENCH: Icon = {
  ios: 'wrench.and.screwdriver',
  android: 'build',
  web: 'build',
}

const SERVICE_ICONS: Record<ServiceKind, Icon> = {
  oil: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
  'oil-filter': {
    ios: 'line.3.horizontal.decrease.circle',
    android: 'filter_alt',
    web: 'filter_alt',
  },
  'air-filter': { ios: 'wind', android: 'air', web: 'air' },
  'chain-lube': { ios: 'link', android: 'link', web: 'link' },
  chain: { ios: 'gearshape.2', android: 'settings', web: 'settings' },
  'tire-pressure': { ios: 'gauge', android: 'speed', web: 'speed' },
  'tire-front': {
    ios: 'circle.circle',
    android: 'trip_origin',
    web: 'trip_origin',
  },
  'tire-rear': {
    ios: 'circle.circle',
    android: 'trip_origin',
    web: 'trip_origin',
  },
  'brake-pads': {
    ios: 'exclamationmark.octagon',
    android: 'front_hand',
    web: 'front_hand',
  },
  'brake-fluid': {
    ios: 'drop.triangle',
    android: 'opacity',
    web: 'opacity',
  },
  coolant: { ios: 'thermometer', android: 'ac_unit', web: 'ac_unit' },
  'spark-plug': { ios: 'bolt', android: 'bolt', web: 'bolt' },
  battery: { ios: 'battery.100', android: 'battery_full', web: 'battery_full' },
  valves: { ios: 'slider.horizontal.3', android: 'tune', web: 'tune' },
  'general-inspection': WRENCH,
  wash: { ios: 'sparkles', android: 'local_car_wash', web: 'local_car_wash' },
  other: WRENCH,
}

export const serviceIcon = (kind: string): Icon =>
  isServiceKind(kind) ? SERVICE_ICONS[kind] : WRENCH

const PAPER: Icon = {
  ios: 'doc.text',
  android: 'description',
  web: 'description',
}

const DOCUMENT_ICONS: Record<DocumentKind, Icon> = {
  soat: {
    ios: 'checkmark.shield',
    android: 'verified_user',
    web: 'verified_user',
  },
  inspection: WRENCH,
  'vehicle-tax': { ios: 'building.columns', android: 'gavel', web: 'gavel' },
  license: { ios: 'person.text.rectangle', android: 'badge', web: 'badge' },
  insurance: { ios: 'shield', android: 'shield', web: 'shield' },
  other: PAPER,
}

export const documentIcon = (kind: string): Icon =>
  DOCUMENT_ICONS[documentKind(kind)]

export const FUEL_ICON: Icon = {
  ios: 'fuelpump',
  android: 'local_gas_station',
  web: 'local_gas_station',
}

export const COST_ICON: Icon = {
  ios: 'creditcard',
  android: 'payments',
  web: 'payments',
}

const COST_ICONS: Record<CostCategory, Icon> = {
  fuel: FUEL_ICON,
  service: WRENCH,
  document: PAPER,
  ride: { ios: 'map', android: 'map', web: 'map' },
  parking: { ios: 'p.circle', android: 'local_parking', web: 'local_parking' },
  toll: { ios: 'road.lanes', android: 'toll', web: 'toll' },
  gear: {
    ios: 'shield.lefthalf.filled',
    android: 'sports_motorsports',
    web: 'sports_motorsports',
  },
  accessory: { ios: 'puzzlepiece', android: 'extension', web: 'extension' },
  fine: { ios: 'ticket', android: 'receipt_long', web: 'receipt_long' },
  insurance: { ios: 'shield', android: 'shield', web: 'shield' },
  tax: { ios: 'building.columns', android: 'gavel', web: 'gavel' },
  wash: { ios: 'sparkles', android: 'local_car_wash', web: 'local_car_wash' },
  other: COST_ICON,
}

export const costIcon = (category: CostCategory) => COST_ICONS[category]
