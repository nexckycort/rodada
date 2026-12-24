const normalize = (plate: string) =>
  plate.toUpperCase().replaceAll(/[^A-Z\d]/g, '')

export const isColombianMotorcyclePlate = (plate: string | null) =>
  plate !== null && /^[A-Z]{3}\d{2}[A-Z]?$/.test(normalize(plate))

export const plateDigit = (
  plate: string | null,
  position: 'first' | 'last'
): number | null => {
  const digits = normalize(plate ?? '').match(/\d/g)
  const digit = position === 'first' ? digits?.[0] : digits?.at(-1)
  return digit === undefined ? null : Number(digit)
}
