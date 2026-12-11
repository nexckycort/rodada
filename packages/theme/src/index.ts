const dark = {
  background: '#0B0F0A',
  foreground: '#F3F4F6',
  card: '#141A14',
  muted: '#1F2937',
  mutedForeground: '#9CA3AF',
  border: '#1F2937',
  primary: '#A3E635',
  primaryForeground: '#1A2E05',
  primarySubtle: '#1A2E05',
  success: '#4ADE80',
  warning: '#FBBF24',
  destructive: '#F87171',
  destructiveForeground: '#450A0A',
  pressed: 'rgba(255, 255, 255, 0.12)',
  scrim: 'rgba(0, 0, 0, 0.55)',
  shadow: 'rgba(0, 0, 0, 0.5)',
  route: '#A3E635',
  routeEnd: '#D9F99D',
  routeGlow: 'rgba(163, 230, 53, 0.22)',
  routeGap: '#9CA3AF',
  routeCasing: '#1A2E05',
  stop: '#4ADE80',
  stopForeground: '#052E16',
  horizon: '#14211A',
  clear: 'transparent',
}

export type Palette = Record<keyof typeof dark, string>

const light: Palette = {
  background: '#F6F7F9',
  foreground: '#111827',
  card: '#FFFFFF',
  muted: '#EEF1F4',
  mutedForeground: '#6B7280',
  border: '#E5E7EB',
  primary: '#84CC16',
  primaryForeground: '#1A2E05',
  primarySubtle: '#ECFCCB',
  success: '#16A34A',
  warning: '#D97706',
  destructive: '#DC2626',
  destructiveForeground: '#FFFFFF',
  pressed: 'rgba(17, 24, 39, 0.08)',
  scrim: 'rgba(17, 24, 39, 0.45)',
  shadow: 'rgba(17, 24, 39, 0.08)',
  route: '#84CC16',
  routeEnd: '#BEF264',
  routeGlow: 'rgba(132, 204, 22, 0.2)',
  routeGap: '#6B7280',
  routeCasing: '#FFFFFF',
  stop: '#16A34A',
  stopForeground: '#FFFFFF',
  horizon: '#ECFCCB',
  clear: 'transparent',
}

export const themes = { light, dark }

export type ThemeName = keyof typeof themes

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const

export const Radius = { sm: 8, md: 12, lg: 20, xl: 28, full: 999 } as const

export const Typography = {
  hero: {
    fontSize: 84,
    fontWeight: '900',
    letterSpacing: -4,
    fontVariant: ['tabular-nums'],
  },
  display: {
    fontSize: 37,
    fontWeight: '800',
    lineHeight: 41,
    letterSpacing: -1.3,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 31,
    letterSpacing: -0.6,
  },
  heading: { fontSize: 18, fontWeight: '700', lineHeight: 24 },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 23 },
  label: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  caption: {
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 16,
    letterSpacing: 1,
  },
  value: { fontSize: 23, fontWeight: '800', fontVariant: ['tabular-nums'] },
  button: { fontSize: 16, fontWeight: '800' },
} as const

export const elevation = (colors: Palette) => `0 6px 20px ${colors.shadow}`

export const sunset = (colors: Palette) => [colors.route, colors.routeEnd]

export const horizon = (colors: Palette) =>
  `linear-gradient(145deg, ${colors.horizon}, ${colors.card})`
