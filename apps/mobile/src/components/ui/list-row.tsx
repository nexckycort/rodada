import type { SymbolViewProps } from 'expo-symbols'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { createStyles, useColors } from '../../theme/use-theme'
import { Icon } from './icon'
import { font, radius, space } from './tokens'

export function ListGroup({ children }: { children: ReactNode }) {
  const styles = useStyles()
  return <View style={styles.group}>{children}</View>
}

export function ListRow({
  icon,
  title,
  meta,
  children,
  below,
  onPress,
}: {
  icon: SymbolViewProps['name']
  title: string
  meta?: string | null
  children?: ReactNode
  below?: ReactNode
  onPress?: () => void
}) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'none'}
      disabled={onPress === undefined}
      android_ripple={{ color: colors.pressed }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
    >
      <View style={styles.tile}>
        <Icon name={icon} size={22} tintColor={colors.primary} />
      </View>
      <View style={styles.body}>
        <View style={styles.line}>
          <View style={styles.text}>
            <Text numberOfLines={2} style={styles.title}>
              {title}
            </Text>
            {meta ? <Text style={styles.meta}>{meta}</Text> : null}
          </View>
          {children}
        </View>
        {below}
      </View>
    </Pressable>
  )
}

export function RowValue({ children }: { children: string }) {
  const styles = useStyles()
  return <Text style={styles.value}>{children}</Text>
}

export function RowChevron() {
  const colors = useColors()
  return (
    <Icon
      name={{
        ios: 'chevron.right',
        android: 'chevron_right',
        web: 'chevron_right',
      }}
      size={18}
      tintColor={colors.mutedForeground}
    />
  )
}

const useStyles = createStyles((colors) => ({
  group: {
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.border,
    gap: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 68,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    backgroundColor: colors.card,
  },
  pressed: { backgroundColor: colors.muted },
  tile: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: space.sm },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  text: { flex: 1, gap: 2 },
  title: { ...font.body, fontWeight: '700', color: colors.foreground },
  meta: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
  value: { ...font.body, fontWeight: '700', color: colors.foreground },
}))
