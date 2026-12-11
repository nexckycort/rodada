const dark = {
  background: '#111315',
  foreground: '#F7F3EC',
  card: '#1B1E20',
  muted: '#272B2D',
  mutedForeground: '#AEB5B3',
  border: '#373D3D',
  primary: '#FF884C',
  primaryForeground: '#251309',
  primarySubtle: '#39281F',
  success: '#88D7AB',
  warning: '#FFD082',
  destructive: '#FF7878',
  destructiveForeground: '#2C0A0A',
  pressed: 'rgba(255, 255, 255, 0.12)',
  scrim: 'rgba(0, 0, 0, 0.52)',
  shadow: 'rgba(0, 0, 0, 0.5)',
  route: '#FF783E',
  routeEnd: '#FFC66C',
  routeGlow: 'rgba(255, 120, 62, 0.22)',
  routeGap: '#AEB5B3',
  routeCasing: '#332016',
  stop: '#91D9D1',
  stopForeground: '#112825',
  horizon: '#34251F',
  clear: 'transparent',
}

export type Palette = Record<keyof typeof dark, string>

const light: Palette = {
  background: '#F3EFE7',
  foreground: '#1D211F',
  card: '#FFFDF7',
  muted: '#E9E5DC',
  mutedForeground: '#565F5C',
  border: '#D7D2C7',
  primary: '#AF410D',
  primaryForeground: '#FFFFFF',
  primarySubtle: '#F8E1D0',
  success: '#176642',
  warning: '#815300',
  destructive: '#AA292C',
  destructiveForeground: '#FFFFFF',
  pressed: 'rgba(29, 33, 31, 0.08)',
  scrim: 'rgba(29, 33, 31, 0.38)',
  shadow: 'rgba(29, 33, 31, 0.18)',
  route: '#B54817',
  routeEnd: '#D77016',
  routeGlow: 'rgba(181, 72, 23, 0.18)',
  routeGap: '#687373',
  routeCasing: '#FFF7E9',
  stop: '#21685E',
  stopForeground: '#FFFFFF',
  horizon: '#F9E9D9',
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
