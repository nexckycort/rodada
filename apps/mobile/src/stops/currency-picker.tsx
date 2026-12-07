import { FlatList } from 'react-native'
import { Chip } from '../components/ui/chip'
import { space } from '../components/ui/tokens'
import { CURRENCIES } from '../i18n/format'
import { createStyles } from '../theme/use-theme'

export function CurrencyPicker({
  value,
  onChange,
}: {
  value: string
  onChange: (currency: string) => void
}) {
  const styles = useStyles()
  const options = CURRENCIES.includes(value)
    ? CURRENCIES
    : [value, ...CURRENCIES]
  return (
    <FlatList
      horizontal
      data={options}
      keyExtractor={(currency) => currency}
      extraData={value}
      showsHorizontalScrollIndicator={false}
      accessibilityRole='radiogroup'
      contentContainerStyle={styles.row}
      renderItem={({ item }) => (
        <Chip
          label={item}
          selected={item === value}
          onPress={() => onChange(item)}
        />
      )}
    />
  )
}

const useStyles = createStyles(() => ({
  row: { gap: space.sm },
}))
