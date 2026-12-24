import { themes } from '@rodada/theme'
import {
  loadData,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  TileMode,
} from '@shopify/react-native-skia'
import { within } from './within'

const FONT_WAIT_MS = 8000

const DASH = [10, 14]

export const colors = themes.dark

const readTypeface = async (source: number) => {
  const typeface = await within(
    loadData(source, (data) => Skia.Typeface.MakeFreeTypeFaceFromData(data)),
    FONT_WAIT_MS
  )
  if (!typeface) throw new Error('A font of the video did not load')
  return typeface
}

export const loadBrushes = async () => {
  const [display, text] = await Promise.all([
    readTypeface(
      require('../../../assets/fonts/BarlowCondensed-ExtraBoldItalic.ttf')
    ),
    readTypeface(require('../../../assets/fonts/Manrope-SemiBold.ttf')),
  ])
  return {
    image: Skia.Paint(),
    route: stroke(colors.route, 10),
    ahead: stroke(colors.routeGap, 5, 0.45),
    casing: stroke(colors.routeCasing, 18),
    glow: stroke(colors.routeGlow, 34),
    gap: dashed(stroke(colors.routeGap, 6)),
    bike: fill(colors.routeEnd),
    halo: fill(colors.routeGlow),
    stop: fill(colors.stop),
    rim: fill(colors.foreground),
    card: fill(colors.card),
    ink: fill(colors.foreground),
    muted: fill(colors.mutedForeground),
    accent: fill(colors.primary),
    track: fill(colors.border),
    topShade: shade(0, 300),
    bottomShade: shade(1280, 820),
    veil: fill(colors.background),
    font: {
      hero: Skia.Font(display, 150),
      title: Skia.Font(display, 58),
      stat: Skia.Font(display, 64),
      brand: Skia.Font(display, 40),
      body: Skia.Font(text, 30),
      label: Skia.Font(text, 24),
      small: Skia.Font(text, 17),
    },
  }
}

export type Brushes = Awaited<ReturnType<typeof loadBrushes>>

const fill = (color: string) => {
  const paint = Skia.Paint()
  paint.setAntiAlias(true)
  paint.setColor(Skia.Color(color))
  return paint
}

const stroke = (color: string, width: number, opacity?: number) => {
  const paint = fill(color)
  paint.setStyle(PaintStyle.Stroke)
  paint.setStrokeWidth(width)
  paint.setStrokeCap(StrokeCap.Round)
  paint.setStrokeJoin(StrokeJoin.Round)
  if (opacity !== undefined) paint.setAlphaf(opacity)
  return paint
}

const dashed = (paint: ReturnType<typeof stroke>) => {
  paint.setPathEffect(Skia.PathEffect.MakeDash(DASH, 0))
  return paint
}

const shade = (from: number, to: number) => {
  const paint = Skia.Paint()
  paint.setShader(
    Skia.Shader.MakeLinearGradient(
      Skia.Point(0, from),
      Skia.Point(0, to),
      [Skia.Color(colors.background), Skia.Color(colors.clear)],
      null,
      TileMode.Clamp
    )
  )
  return paint
}
