import type { ReactNode } from 'react'
import { Modal, Pressable } from 'react-native'
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'
import { radius, space } from '../components/ui/tokens'
import { createStyles } from '../theme/use-theme'

export function BottomModal({
  open,
  onClose,
  children,
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
}) {
  return (
    <Modal
      visible={open}
      animationType='slide'
      presentationStyle='formSheet'
      onRequestClose={onClose}
    >
      {open ? (
        <SafeAreaProvider>
          <Sheet>{children}</Sheet>
        </SafeAreaProvider>
      ) : null}
    </Modal>
  )
}

function Sheet({ children }: { children: ReactNode }) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  return (
    <Pressable
      style={[
        styles.sheet,
        {
          paddingTop: insets.top + space.lg,
          paddingBottom: insets.bottom + space.xl,
        },
      ]}
      onPress={() => undefined}
    >
      {children}
    </Pressable>
  )
}

const useStyles = createStyles((colors) => ({
  sheet: {
    flex: 1,
    backgroundColor: colors.card,
    paddingHorizontal: space.lg,
    gap: space.md,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
}))
