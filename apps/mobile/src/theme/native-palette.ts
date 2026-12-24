import { type Palette, themes } from '@rodada/theme'
import { savedThemePreference } from './preference'

export type NativePalette = Pick<
  Palette,
  | 'card'
  | 'muted'
  | 'foreground'
  | 'mutedForeground'
  | 'primary'
  | 'primaryForeground'
  | 'success'
  | 'warning'
  | 'destructive'
>

export type NativePalettes = {
  readonly light: NativePalette
  readonly dark: NativePalette
}

export const nativePalette = (theme: keyof typeof themes): NativePalette => {
  const colors = themes[theme]
  return {
    card: colors.card,
    muted: colors.muted,
    foreground: colors.foreground,
    mutedForeground: colors.mutedForeground,
    primary: colors.primary,
    primaryForeground: colors.primaryForeground,
    success: colors.success,
    warning: colors.warning,
    destructive: colors.destructive,
  }
}

export const chosenPalettes = (): NativePalettes => {
  const preference = savedThemePreference()
  if (preference === 'system')
    return { light: nativePalette('light'), dark: nativePalette('dark') }
  const colors = nativePalette(preference)
  return { light: colors, dark: colors }
}
