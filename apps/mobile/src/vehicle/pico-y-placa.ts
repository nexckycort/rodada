export type PicoYPlacaCity =
  | 'bogota'
  | 'medellin'
  | 'cali'
  | 'barranquilla'
  | 'bucaramanga'

export const PICO_Y_PLACA_CITIES: readonly PicoYPlacaCity[] = [
  'bogota',
  'medellin',
  'cali',
  'barranquilla',
  'bucaramanga',
]

const RESTRICTED: Record<PicoYPlacaCity, readonly (readonly number[])[]> = {
  bogota: [
    [2, 3],
    [4, 5],
    [6, 7],
    [8, 9],
    [0, 1],
  ],
  medellin: [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [8, 9],
  ],
  cali: [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [8, 9],
  ],
  barranquilla: [[], [], [], [], []],
  bucaramanga: [
    [4, 5],
    [6, 7],
    [8, 9],
    [0, 1],
    [2, 3],
  ],
}

const START_HOUR = 7
const END_HOUR = 20

export type PicoYPlacaStatus = 'allowed' | 'restricted'

export const picoYPlacaStatus = (
  city: PicoYPlacaCity,
  digit: number,
  now: Date
): PicoYPlacaStatus => {
  const weekday = now.getDay()
  if (weekday === 0 || weekday === 6) return 'allowed'
  if (now.getHours() < START_HOUR || now.getHours() >= END_HOUR) {
    return 'allowed'
  }
  const restricted = RESTRICTED[city][weekday - 1] ?? []
  return restricted.includes(digit) ? 'restricted' : 'allowed'
}

export const plateDigit = (plate: string | null): number | null => {
  const match = plate?.match(/(\d)\D*$/)
  return match ? Number(match[1]) : null
}
