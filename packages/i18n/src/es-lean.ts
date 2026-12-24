export const esLean = {
  title: 'Inclinación estimada',
  maxLeft: 'Máx. izquierda (est.)',
  maxRight: 'Máx. derecha (est.)',
  left: 'Izquierda',
  right: 'Derecha',
  range: (from: number, to: number | null) =>
    to === null ? `${from}° o más` : `${from}° a ${to}°`,
  share: (percent: number) =>
    percent > 0 && percent < 1 ? '<1 %' : `${Math.round(percent)} %`,
  rowLabel: (range: string, left: string, right: string) =>
    `${range}: izquierda ${left}, derecha ${right} del tiempo`,
  distribution: 'Tiempo en cada ángulo, a más de 20 km/h',
  hint: 'La calculamos con tu velocidad y tus curvas del GPS, no con un sensor en la moto. Es una referencia: en curvas cortas puede quedarse corta unos 15°. No la uses para medir tu límite.',
  empty:
    'Esta rodada no tiene suficiente GPS a más de 20 km/h para estimar la inclinación.',
}
