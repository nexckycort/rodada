import { Text, View } from 'react-native'
import { createStyles } from '../../theme/use-theme'
import { font, space } from './tokens'

export function Kicker({ children }: { children: string }) {
  const styles = useStyles()
  return (
    <View style={styles.row}>
      <View style={styles.bar} />
      <Text style={styles.label}>{children}</Text>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  bar: {
    width: 24,
    height: 3,
    backgroundColor: colors.primary,
    transform: [{ skewX: '-30deg' }],
  },
  label: {
    ...font.caption,
    flexShrink: 1,
    textTransform: 'uppercase',
    color: colors.primary,
  },
}))
