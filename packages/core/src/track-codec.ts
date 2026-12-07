import type { GpsSample } from './model.ts'

const VERSION = 'r1:'
const COORD = 1e6
const TENTHS = 10
const HUNDREDTHS = 100

export const encodeSamples = (samples: readonly GpsSample[]) => {
  const previous = { t: 0, lat: 0, lon: 0, alt: 0 }
  const chunks = samples.map((sample) => {
    const t = Math.round(sample.t)
    const lat = Math.round(sample.lat * COORD)
    const lon = Math.round(sample.lon * COORD)
    const alt = sample.alt === null ? null : Math.round(sample.alt * TENTHS)
    const encoded =
      encodeSigned(t - previous.t) +
      encodeSigned(lat - previous.lat) +
      encodeSigned(lon - previous.lon) +
      encodeNullable(alt === null ? null : alt - previous.alt) +
      encodeNullable(quantize(sample.accuracy, TENTHS)) +
      encodeNullable(quantize(sample.speed, HUNDREDTHS)) +
      encodeNullable(quantize(sample.heading, TENTHS))
    previous.t = t
    previous.lat = lat
    previous.lon = lon
    previous.alt = alt ?? previous.alt
    return encoded
  })
  return VERSION + chunks.join('')
}

export const decodeSamples = (encoded: string): GpsSample[] => {
  if (!encoded.startsWith(VERSION)) return []
  const reader = { text: encoded, index: VERSION.length }
  const previous = { t: 0, lat: 0, lon: 0, alt: 0 }
  const samples: GpsSample[] = []
  while (reader.index < reader.text.length) {
    previous.t += readSigned(reader)
    previous.lat += readSigned(reader)
    previous.lon += readSigned(reader)
    const altDelta = readNullable(reader)
    previous.alt += altDelta ?? 0
    const accuracy = readNullable(reader)
    const speed = readNullable(reader)
    const heading = readNullable(reader)
    samples.push({
      t: previous.t,
      lat: previous.lat / COORD,
      lon: previous.lon / COORD,
      alt: altDelta === null ? null : previous.alt / TENTHS,
      accuracy: accuracy === null ? null : accuracy / TENTHS,
      speed: speed === null ? null : speed / HUNDREDTHS,
      heading: heading === null ? null : heading / TENTHS,
    })
  }
  return samples
}

const quantize = (value: number | null, scale: number) =>
  value === null || !Number.isFinite(value) ? null : Math.round(value * scale)

const zigzag = (value: number) => (value < 0 ? -2 * value - 1 : 2 * value)

const unzigzag = (value: number) =>
  value % 2 === 1 ? -(value + 1) / 2 : value / 2

const encodeUnsigned = (value: number) => {
  const chars: string[] = []
  const rest = { value }
  while (rest.value >= 32) {
    chars.push(String.fromCharCode((0x20 | (rest.value % 32)) + 63))
    rest.value = Math.floor(rest.value / 32)
  }
  chars.push(String.fromCharCode(rest.value + 63))
  return chars.join('')
}

const encodeSigned = (value: number) => encodeUnsigned(zigzag(value))

const encodeNullable = (value: number | null) =>
  encodeUnsigned(value === null ? 0 : zigzag(value) + 1)

type Reader = { readonly text: string; index: number }

const readUnsigned = (reader: Reader) => {
  const acc = { value: 0, factor: 1 }
  while (reader.index < reader.text.length) {
    const chunk = reader.text.charCodeAt(reader.index++) - 63
    acc.value += (chunk % 32) * acc.factor
    acc.factor *= 32
    if (chunk < 32) break
  }
  return acc.value
}

const readSigned = (reader: Reader) => unzigzag(readUnsigned(reader))

const readNullable = (reader: Reader) => {
  const raw = readUnsigned(reader)
  return raw === 0 ? null : unzigzag(raw - 1)
}
