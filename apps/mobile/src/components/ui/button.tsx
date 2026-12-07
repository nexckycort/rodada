import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import { createContext, type ReactNode, use } from 'react'
import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  StyleSheet,
  Text,
} from 'react-native'
import { createStyles, useColors } from '../../theme/use-theme'
import { font, MIN_TOUCH, radius, space } from './tokens'

export type ButtonVariant =
  | 'default'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive'

export type ButtonSize = 'sm' | 'default' | 'lg' | 'xl' | 'icon'

const ButtonContext = createContext<{
  variant: ButtonVariant
  size: ButtonSize
}>({ variant: 'default', size: 'default' })

export function Button({
  variant = 'default',
  size = 'default',
  disabled = false,
  style,
  children,
  ...props
}: Omit<PressableProps, 'children' | 'style'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  style?: PressableProps['style']
  children: ReactNode
}) {
  const styles = useStyles()
  const variants = useVariantStyles()
  const colors = useColors()
  return (
    <ButtonContext value={{ variant, size }}>
      <Pressable
        accessibilityRole='button'
        accessibilityState={{ disabled }}
        disabled={disabled}
        android_ripple={{ color: colors.pressed }}
        style={(state) => [
          styles.base,
          sizeStyles[size],
          variants[variant],
          state.pressed ? styles.pressed : null,
          disabled ? styles.disabled : null,
          typeof style === 'function' ? style(state) : style,
        ]}
        {...props}
      >
        {children}
      </Pressable>
    </ButtonContext>
  )
}

export function ButtonText({ children }: { children: ReactNode }) {
  const styles = useStyles()
  const textStyles = useTextStyles()
  const context = use(ButtonContext)
  return (
    <Text
      numberOfLines={1}
      style={[
        styles.text,
        textStyles[context.variant],
        context.size === 'xl' ? styles.large : null,
        context.size === 'sm' ? styles.small : null,
      ]}
    >
      {children}
    </Text>
  )
}

export function ButtonIcon({ name }: { name: SymbolViewProps['name'] }) {
  const context = use(ButtonContext)
  const textStyles = useTextStyles()
  return (
    <SymbolView
      name={name}
      size={ICON_SIZES[context.size]}
      weight='semibold'
      tintColor={textStyles[context.variant].color}
    />
  )
}

export function ButtonSpinner() {
  const context = use(ButtonContext)
  const textStyles = useTextStyles()
  return <ActivityIndicator color={textStyles[context.variant].color} />
}

const ICON_SIZES = { sm: 16, default: 20, lg: 22, xl: 28, icon: 22 } as const

const useStyles = createStyles(() => ({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.4 },
  text: font.button,
  large: { fontSize: 19, fontWeight: '800' },
  small: { fontSize: 14 },
}))

const sizeStyles = StyleSheet.create({
  sm: {
    minHeight: MIN_TOUCH,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
  },
  default: { minHeight: MIN_TOUCH, paddingHorizontal: space.lg },
  lg: { minHeight: 56, paddingHorizontal: space.xl },
  xl: { minHeight: 68, paddingHorizontal: space.xl, borderRadius: radius.lg },
  icon: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: radius.full },
})

const useVariantStyles = createStyles((colors) => ({
  default: { backgroundColor: colors.primary },
  secondary: {
    backgroundColor: colors.muted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  outline: { borderWidth: 1.5, borderColor: colors.border },
  ghost: {},
  destructive: { backgroundColor: colors.destructive },
}))

const useTextStyles = createStyles((colors) => ({
  default: { color: colors.primaryForeground },
  secondary: { color: colors.foreground },
  outline: { color: colors.foreground },
  ghost: { color: colors.foreground },
  destructive: { color: colors.destructiveForeground },
}))
