import type { SkCanvas, SkFont, SkPaint } from '@shopify/react-native-skia'

const PICTOGRAMS = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu

const ELLIPSIS = '…'

export const plainText = (text: string) =>
  text.replace(PICTOGRAMS, '').replace(/\s+/g, ' ').trim()

export const fitText = (
  text: string,
  maxWidth: number,
  measure: (text: string) => number
) => {
  if (measure(text) <= maxWidth) return text
  const search = { low: 0, high: text.length }
  while (search.low < search.high) {
    const middle = Math.ceil((search.low + search.high) / 2)
    const fits = measure(text.slice(0, middle).trimEnd() + ELLIPSIS) <= maxWidth
    if (fits) search.low = middle
    else search.high = middle - 1
  }
  return text.slice(0, search.low).trimEnd() + ELLIPSIS
}

export const writeText = (
  canvas: SkCanvas,
  text: string,
  place: {
    readonly x: number
    readonly y: number
    readonly maxWidth: number
    readonly align?: 'left' | 'center' | 'right'
  },
  font: SkFont,
  paint: SkPaint
) => {
  const shown = fitText(text, place.maxWidth, (part) => font.getTextWidth(part))
  const width =
    place.align === undefined || place.align === 'left'
      ? 0
      : font.getTextWidth(shown)
  canvas.drawText(
    shown,
    place.align === 'center' ? place.x - width / 2 : place.x - width,
    place.y,
    paint,
    font
  )
}
