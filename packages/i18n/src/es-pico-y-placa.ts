type When = 'today' | 'tomorrow'

const capital: Record<When, string> = { today: 'Hoy', tomorrow: 'Mañana' }

export const esPicoYPlaca = {
  title: 'Pico y placa',
  entryHint: 'Si tu moto puede salir hoy y mañana en tu ciudad',
  choose: 'Elige tu ciudad para saber si puedes salir hoy.',
  badge: {
    restricted: 'Restringida',
    free: 'Puedes salir',
    exempt: 'Exenta',
    other: 'Con límites',
    unconfirmed: 'Sin confirmar',
    'no-plate': 'Falta la placa',
  },
  allDay: 'en todo el día',
  range: (from: string, to: string) => `de ${from} a ${to}`,
  and: ' y ',
  midnight: 'medianoche',
  am: 'a. m.',
  pm: 'p. m.',
  restricted: (when: When, hours: string) =>
    `${capital[when]} no puedes salir ${hours}.`,
  restrictedZone: (when: When, hours: string) =>
    `${capital[when]} no puedes circular por la zona restringida ${hours}.`,
  free: (when: When) => `${capital[when]} tu placa puede salir.`,
  weekend: (when: When) => `${capital[when]} no hay pico y placa.`,
  holiday: (when: When) => `${capital[when]} es festivo: no hay pico y placa.`,
  suspended: (when: When) => `${capital[when]} está suspendido.`,
  exempt: 'Las motos no tienen pico y placa.',
  other: 'Sin dígitos de placa, pero con límites de hora y zona.',
  unconfirmed: (when: When) =>
    `${capital[when]}: sin confirmar. Mira la fuente antes de salir.`,
  unconfirmedHoliday: (when: When) =>
    `${capital[when]} es festivo y la fuente no dice si aplica. Sin confirmar.`,
  noPlate: 'Agrega la placa de tu moto para saber si puedes salir.',
  addPlate: 'Agregar la placa',
  addBike: 'Agregar moto',
  digits: (when: When, digits: string) =>
    `${capital[when]} restringe ${digits}.`,
  counts: {
    first: (digit: number) =>
      `En motos cuenta el primer número de la placa. El tuyo es ${digit}.`,
    last: (digit: number) =>
      `Cuenta el último número de la placa, no la letra final. El tuyo es ${digit}.`,
  },
  cities: 'Tus ciudades',
  citiesHint:
    'Solo están las ciudades con una fuente oficial que pudimos leer. Si falta la tuya, consulta a tu alcaldía.',
  registered: '¿Dónde está matriculada tu moto?',
  registeredHint: 'Mientras no elijas, mostramos el horario más largo.',
  appliesTo: 'A qué motos aplica',
  exemptions: 'Excepciones',
  limits: 'Otros límites para motos',
  passenger: 'Parrillero',
  sources: 'Fuentes',
  validity: {
    norm: (day: string) => `Vigente hasta el ${day}.`,
    review: (day: string) =>
      `No encontramos una fecha de fin vigente. La damos por confirmada hasta el ${day}.`,
    expired: (day: string) =>
      `Sin confirmar: lo último que pudimos comprobar llega hasta el ${day}.`,
  },
  consulted: (day: string) => `Consultado el ${day}.`,
  disclaimer:
    'Las normas cambian sin aviso. Confirma en la fuente: mandan la alcaldía y los agentes de tránsito.',
  reminders: {
    title: 'Avisos de pico y placa',
    evening: 'La noche anterior',
    eveningHint: 'A las 7:00 p. m., hora de Colombia',
    morning: 'En la mañana',
    morningHint: 'Media hora antes de que empiece',
    restricted: (when: When, city: string, hours: string) =>
      `${capital[when]} no puedes salir en ${city} ${hours}`,
    restrictedZone: (when: When, city: string, hours: string) =>
      `${capital[when]} no puedes circular por la zona restringida de ${city} ${hours}`,
    unconfirmed: (when: When, city: string) =>
      `${capital[when]} puede haber pico y placa en ${city}, sin confirmar. Mira la fuente`,
    expiring: (city: string) =>
      `Desde mañana no tenemos confirmado el pico y placa de ${city}. Mira la fuente`,
  },
}
