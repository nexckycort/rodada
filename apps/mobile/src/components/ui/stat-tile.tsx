import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import { createStyles } from '../../theme/use-theme'
import { font, space } from './tokens'

export function StatGrid({ children }: { children: ReactNode }) {
  const styles = useStyles()
  return <View style={styles.grid}>{children}</View>
}

export function StatTile({ label, value }: { label: string; value: string }) {
  const styles = useStyles()
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={styles.tile}
    >
      <Text numberOfLines={1} adjustsFontSizeToFit style={styles.value}>
        {value}
      </Text>
      <Text numberOfLines={1} style={styles.label}>
        {label}
      </Text>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.lg },
  tile: { width: '50%', gap: 2, paddingRight: space.sm },
  value: { ...font.value, color: colors.foreground },
  label: { ...font.label, color: colors.mutedForeground },
}))
