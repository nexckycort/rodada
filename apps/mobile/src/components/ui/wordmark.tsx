import { Image } from 'expo-image'
import { Text, View } from 'react-native'
import { strings } from '../../i18n/strings'
import { createStyles } from '../../theme/use-theme'
import { font, space } from './tokens'

export function Wordmark() {
  const styles = useStyles()
  return (
    <View accessible accessibilityLabel={strings.appName} style={styles.row}>
      <Image
        source={require('../../../assets/symbol.webp')}
        contentFit='contain'
        style={styles.symbol}
      />
      <Text maxFontSizeMultiplier={1.2} style={styles.name}>
        {strings.appName}
      </Text>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  symbol: { width: 38, height: 27 },
  name: {
    ...font.title,
    color: colors.foreground,
    textTransform: 'uppercase',
    paddingRight: space.xs,
  },
}))
