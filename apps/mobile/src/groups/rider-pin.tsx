import { Text, View } from 'react-native'
import { font, radius, space } from '../components/ui/tokens'
import { createStyles } from '../theme/use-theme'

export function RiderPin({
  name,
  initials,
  detail,
}: {
  name: string
  initials: string
  detail: string
}) {
  const styles = useStyles()
  return (
    <View
      accessible
      accessibilityLabel={`${name}. ${detail}`}
      style={styles.pin}
    >
      <View style={styles.label}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={styles.name}>
          {name}
        </Text>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.4}
          style={styles.detail}
        >
          {detail}
        </Text>
      </View>
      <RiderAvatar initials={initials} />
    </View>
  )
}

export function RiderAvatar({ initials }: { initials: string }) {
  const styles = useStyles()
  return (
    <View style={styles.avatar}>
      <Text maxFontSizeMultiplier={1.2} style={styles.initials}>
        {initials}
      </Text>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  pin: { alignItems: 'center', gap: 2, maxWidth: 160 },
  label: {
    alignItems: 'center',
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
  },
  name: { ...font.label, color: colors.foreground },
  detail: {
    ...font.label,
    fontSize: 11,
    lineHeight: 14,
    color: colors.mutedForeground,
  },
  avatar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 2.5,
    borderColor: colors.routeCasing,
    backgroundColor: colors.stop,
  },
  initials: { ...font.label, fontWeight: '800', color: colors.stopForeground },
}))
