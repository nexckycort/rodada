import { useEffect, useState } from 'react'
import {
  Keyboard,
  Platform,
  ScrollView,
  type ScrollViewProps,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export function KeyboardScrollView({ style, ...props }: ScrollViewProps) {
  const covered = useKeyboardCover()
  return (
    <ScrollView
      keyboardShouldPersistTaps='handled'
      automaticallyAdjustKeyboardInsets
      {...props}
      style={[style, Platform.OS === 'android' && { marginBottom: covered }]}
    />
  )
}

export const useKeyboardCover = () => {
  const insets = useSafeAreaInsets()
  const [height, setHeight] = useState(0)
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', (event) =>
      setHeight(event.endCoordinates.height)
    )
    const hidden = Keyboard.addListener('keyboardDidHide', () => setHeight(0))
    return () => {
      shown.remove()
      hidden.remove()
    }
  }, [])
  if (height === 0) return 0
  return height + insets.bottom
}
