import { SymbolView, type SymbolViewProps } from 'expo-symbols'

export function Icon(props: SymbolViewProps) {
  return (
    <SymbolView
      {...props}
      accessibilityElementsHidden
      importantForAccessibility='no-hide-descendants'
    />
  )
}
