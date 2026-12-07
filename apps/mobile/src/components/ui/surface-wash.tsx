import { horizon } from '@rodada/theme'
import { StyleSheet, View } from 'react-native'
import { createStyles } from '../../theme/use-theme'

export function SurfaceWash() {
  const styles = useStyles()
  return (
    <View
      pointerEvents='none'
      accessibilityElementsHidden
      importantForAccessibility='no-hide-descendants'
      style={styles.wash}
    />
  )
}

const useStyles = createStyles((colors) => ({
  wash: {
    ...StyleSheet.absoluteFill,
    experimental_backgroundImage: horizon(colors),
  },
}))
