import type { SymbolViewProps } from 'expo-symbols'
import { Text, View } from 'react-native'
import { Icon } from '../components/ui/icon'
import { font, radius, space } from '../components/ui/tokens'
import { createStyles, useColors } from '../theme/use-theme'

export type BadgeTone = 'unknown' | 'ok' | 'warning' | 'expired'

const ICONS: Record<BadgeTone, SymbolViewProps['name']> = {
  unknown: {
    ios: 'questionmark',
    android: 'question_mark',
    web: 'question_mark',
  },
  ok: { ios: 'checkmark', android: 'check', web: 'check' },
  warning: { ios: 'clock', android: 'schedule', web: 'schedule' },
  expired: {
    ios: 'exclamationmark',
    android: 'priority_high',
    web: 'priority_high',
  },
}

export function StatusBadge({
  tone,
  label,
}: {
  tone: BadgeTone
  label: string
}) {
  const styles = useStyles()
  const tint = useToneColor(tone)
  return (
    <View style={[styles.badge, { borderColor: tint }]}>
      <Icon name={ICONS[tone]} size={13} weight='bold' tintColor={tint} />
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
    </View>
  )
}

export const useToneColor = (tone: BadgeTone) => {
  const colors = useColors()
  return {
    unknown: colors.mutedForeground,
    ok: colors.success,
    warning: colors.warning,
    expired: colors.destructive,
  }[tone]
}

const useStyles = createStyles((colors) => ({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
    backgroundColor: colors.card,
  },
  label: { ...font.label, fontSize: 12 },
}))
