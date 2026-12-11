import type { ReactNode } from 'react'
import { Modal, Pressable } from 'react-native'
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
  const styles = useStyles()
  return (
    <Modal
      visible={open}
      animationType='slide'
      presentationStyle='formSheet'
      onRequestClose={onClose}
    >
      {open ? (
        <Pressable style={styles.sheet} onPress={() => undefined}>
          {children}
        </Pressable>
      ) : null}
    </Modal>
  )
}

const useStyles = createStyles((colors) => ({
  sheet: {
    flex: 1,
    backgroundColor: colors.card,
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
    paddingBottom: space.xl,
    gap: space.md,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
}))
