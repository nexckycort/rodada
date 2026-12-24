import type { ManeuverKind } from '@rodada/core'
import type { SymbolViewProps } from 'expo-symbols'
import { Icon } from '../components/ui/icon'

export function ManeuverIcon({
  kind,
  size,
  color,
}: {
  kind: ManeuverKind
  size: number
  color: string
}) {
  return <Icon name={ICONS[kind]} size={size} weight='bold' tintColor={color} />
}

const ICONS: Record<ManeuverKind, SymbolViewProps['name']> = {
  straight: { ios: 'arrow.up', android: 'straight', web: 'straight' },
  slightLeft: {
    ios: 'arrow.up.left',
    android: 'turn_slight_left',
    web: 'turn_slight_left',
  },
  left: {
    ios: 'arrow.turn.up.left',
    android: 'turn_left',
    web: 'turn_left',
  },
  sharpLeft: {
    ios: 'arrow.down.left',
    android: 'turn_sharp_left',
    web: 'turn_sharp_left',
  },
  slightRight: {
    ios: 'arrow.up.right',
    android: 'turn_slight_right',
    web: 'turn_slight_right',
  },
  right: {
    ios: 'arrow.turn.up.right',
    android: 'turn_right',
    web: 'turn_right',
  },
  sharpRight: {
    ios: 'arrow.down.right',
    android: 'turn_sharp_right',
    web: 'turn_sharp_right',
  },
  keepLeft: {
    ios: 'arrow.up.left',
    android: 'fork_left',
    web: 'fork_left',
  },
  keepRight: {
    ios: 'arrow.up.right',
    android: 'fork_right',
    web: 'fork_right',
  },
  uTurn: {
    ios: 'arrow.uturn.down',
    android: 'u_turn_left',
    web: 'u_turn_left',
  },
  roundabout: {
    ios: 'arrow.triangle.2.circlepath',
    android: 'roundabout_right',
    web: 'roundabout_right',
  },
  ferry: {
    ios: 'ferry',
    android: 'directions_boat',
    web: 'directions_boat',
  },
  via: { ios: 'mappin', android: 'location_on', web: 'location_on' },
  arrive: {
    ios: 'flag.checkered',
    android: 'sports_score',
    web: 'sports_score',
  },
  unknown: { ios: 'map', android: 'route', web: 'route' },
}
