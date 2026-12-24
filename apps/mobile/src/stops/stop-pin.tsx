import type { StopKind } from '@rodada/core'
import { Text, View } from 'react-native'
import { Icon } from '../components/ui/icon'
import { font } from '../components/ui/tokens'
import { createStyles, useColors } from '../theme/use-theme'
import { stopIcon } from './stop-kind'

export function StopPin({ kind }: { kind: StopKind | null }) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <View style={styles.pin}>
      <Icon name={stopIcon(kind)} size={18} tintColor={colors.stopForeground} />
    </View>
  )
}

export function OrderPin({ order }: { order: number }) {
  const styles = useStyles()
  return (
    <View style={styles.pin}>
      <Text maxFontSizeMultiplier={1.2} style={styles.order}>
        {order}
      </Text>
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
  order: { ...font.heading, color: colors.stopForeground },
}))
