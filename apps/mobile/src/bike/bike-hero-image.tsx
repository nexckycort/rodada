import { Image } from 'expo-image'
import { type StyleProp, View, type ViewStyle } from 'react-native'
import { createStyles } from '../theme/use-theme'

export function BikeHeroImage({ style }: { style: StyleProp<ViewStyle> }) {
  const styles = useStyles()
  return (
    <View
      style={style}
      accessibilityElementsHidden
      importantForAccessibility='no-hide-descendants'
    >
      <Image
        source={require('../../assets/motorcycle-hero.webp')}
        contentFit='cover'
        style={styles.image}
      />
      <View pointerEvents='none' style={styles.fade} />
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  image: { flex: 1 },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 72,
    experimental_backgroundImage: `linear-gradient(to bottom, ${colors.background}00, ${colors.background})`,
  },
}))
