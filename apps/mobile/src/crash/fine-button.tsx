import { Pressable, Text } from 'react-native'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'

export function FineButton({ onPress }: { onPress: () => void }) {
  const styles = useStyles()
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={strings.crash.fine}
      onPress={onPress}
      style={(state) => [styles.button, state.pressed ? styles.pressed : null]}
    >
      <Text adjustsFontSizeToFit numberOfLines={2} style={styles.text}>
        {strings.crash.fine}
      </Text>
    </Pressable>
  )
}

const useStyles = createStyles((colors) => ({
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.lg,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: colors.primary,
  },
  pressed: { opacity: 0.8 },
  text: {
    ...font.display,
    color: colors.primaryForeground,
    textAlign: 'center',
  },
}))
