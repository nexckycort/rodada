import type { StopKind } from '@rodada/core'
import type { SymbolViewProps } from 'expo-symbols'
import { strings } from '../i18n/strings'

export const STOP_ICONS: Record<
  StopKind | 'untagged',
  SymbolViewProps['name']
> = {
  fuel: {
    ios: 'fuelpump.fill',
    android: 'local_gas_station',
    web: 'local_gas_station',
  },
  food: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  meetup: { ios: 'person.3.fill', android: 'groups', web: 'groups' },
  photo: { ios: 'camera.fill', android: 'photo_camera', web: 'photo_camera' },
  viewpoint: { ios: 'binoculars.fill', android: 'landscape', web: 'landscape' },
  toll: { ios: 'banknote.fill', android: 'toll', web: 'toll' },
  breakdown: {
    ios: 'wrench.and.screwdriver.fill',
    android: 'build',
    web: 'build',
  },
  other: { ios: 'mappin', android: 'place', web: 'place' },
  untagged: {
    ios: 'pause.circle.fill',
    android: 'pause_circle',
    web: 'pause_circle',
  },
}

export const APPLE_STOP_ICONS: Record<StopKind | 'untagged', string> = {
  fuel: 'fuelpump.fill',
  food: 'fork.knife',
  meetup: 'person.3.fill',
  photo: 'camera.fill',
  viewpoint: 'binoculars.fill',
  toll: 'banknote.fill',
  breakdown: 'wrench.and.screwdriver.fill',
  other: 'mappin',
  untagged: 'pause.circle.fill',
}

export const stopIcon = (kind: StopKind | null) =>
  STOP_ICONS[kind ?? 'untagged']

export const stopLabel = (kind: StopKind | null) =>
  kind ? strings.stops.kinds[kind] : strings.stops.untagged
