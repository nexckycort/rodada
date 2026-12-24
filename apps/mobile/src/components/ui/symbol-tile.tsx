import type { SymbolViewProps } from 'expo-symbols'
import { View } from 'react-native'
import { createStyles, useColors } from '../../theme/use-theme'
import { Icon } from './icon'
import { radius } from './tokens'

export function SymbolTile({ name }: { name: SymbolViewProps['name'] }) {
  const colors = useColors()
  const styles = useStyles()
  return (
    <View style={styles.tile} accessibilityElementsHidden>
      <Icon
        name={name}
        tintColor={colors.primary}
        size={26}
        weight='semibold'
      />
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  tile: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySubtle,
  },
}))
