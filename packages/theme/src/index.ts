const dark = {
  background: '#0C0D0E',
  foreground: '#FFFFFF',
  card: '#17181B',
  muted: '#242528',
  mutedForeground: '#ACADB1',
  border: '#303032',
  primary: '#FF631F',
  primaryForeground: '#100C09',
  primarySubtle: '#2A1710',
  success: '#88D7AB',
  warning: '#FFD082',
  destructive: '#FF7878',
  destructiveForeground: '#2C0A0A',
  pressed: 'rgba(255, 255, 255, 0.12)',
  scrim: 'rgba(0, 0, 0, 0.52)',
  shadow: 'rgba(0, 0, 0, 0.5)',
  route: '#FF631F',
  routeEnd: '#FF9055',
  routeGlow: 'rgba(255, 99, 31, 0.22)',
  routeGap: '#ACADB1',
  routeCasing: '#2A1710',
  stop: '#91D9D1',
  stopForeground: '#112825',
  horizon: '#1E1714',
  switchThumb: '#FFFFFF',
  switchTrack: '#4A4B50',
  clear: 'transparent',
}

export type Palette = Record<keyof typeof dark, string>

const light: Palette = {
  background: '#F6F6F5',
  foreground: '#0A0B0C',
  card: '#FFFFFF',
  muted: '#EBEBEA',
  mutedForeground: '#5B5C61',
  border: '#DCDCDA',
  primary: '#C2430B',
  primaryForeground: '#FFFFFF',
  primarySubtle: '#FFE8DD',
  success: '#176642',
  warning: '#815300',
  destructive: '#AA292C',
  destructiveForeground: '#FFFFFF',
  pressed: 'rgba(10, 11, 12, 0.08)',
  scrim: 'rgba(10, 11, 12, 0.38)',
  shadow: 'rgba(10, 11, 12, 0.14)',
  route: '#D94A0B',
  routeEnd: '#FF631F',
  routeGlow: 'rgba(217, 74, 11, 0.18)',
  routeGap: '#6B6C71',
  routeCasing: '#FFF1EA',
  stop: '#21685E',
  stopForeground: '#FFFFFF',
  horizon: '#FFF1EA',
  switchThumb: '#FFFFFF',
  switchTrack: '#B9BABD',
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

export const Radius = { sm: 8, md: 10, lg: 18, xl: 24, full: 999 } as const

const DISPLAY = 'BarlowCondensed-ExtraBoldItalic'
const TEXT = 'Manrope'

export const Typography = {
  hero: { fontFamily: DISPLAY, fontSize: 96, letterSpacing: -2 },
  display: {
    fontFamily: DISPLAY,
    fontSize: 44,
    lineHeight: 46,
    letterSpacing: -0.8,
  },
  title: {
    fontFamily: DISPLAY,
    fontSize: 32,
    lineHeight: 35,
  },
  heading: {
    fontFamily: TEXT,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 24,
  },
  body: { fontFamily: TEXT, fontSize: 16, fontWeight: '500', lineHeight: 24 },
  label: { fontFamily: TEXT, fontSize: 13, fontWeight: '600', lineHeight: 18 },
  caption: {
    fontFamily: TEXT,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 16,
    letterSpacing: 1.8,
  },
  value: {
    fontFamily: TEXT,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  button: { fontFamily: TEXT, fontSize: 16, fontWeight: '700' },
} as const

export const elevation = (colors: Palette) => `0 6px 20px ${colors.shadow}`

export const sunset = (colors: Palette) => [colors.route, colors.routeEnd]

export const horizon = (colors: Palette) =>
  `linear-gradient(145deg, ${colors.horizon}, ${colors.card})`
