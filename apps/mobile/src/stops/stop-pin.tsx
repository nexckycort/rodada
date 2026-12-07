import type { StopKind } from '@rodada/core'
import { SymbolView } from 'expo-symbols'
import { View } from 'react-native'
import { createStyles, useColors } from '../theme/use-theme'
import { stopIcon } from './stop-kind'

export function StopPin({ kind }: { kind: StopKind | null }) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <View style={styles.pin}>
      <SymbolView
        name={stopIcon(kind)}
        size={18}
        tintColor={colors.stopForeground}
      />
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  pin: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: colors.routeCasing,
    backgroundColor: colors.stop,
  },
}))
