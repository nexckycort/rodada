import type { Strings } from './es.ts'

type When = 'today' | 'tomorrow'

const capital: Record<When, string> = { today: 'Today', tomorrow: 'Tomorrow' }

export const enPicoYPlaca: Strings['picoYPlaca'] = {
  title: 'Pico y placa',
  entryHint: 'Whether your bike can go out today and tomorrow in your city',
  choose: 'Choose your city to know if you can go out today.',
  badge: {
    restricted: 'Restricted',
    free: 'Can go out',
    exempt: 'Exempt',
    other: 'With limits',
    unconfirmed: 'Unconfirmed',
    'no-plate': 'Plate missing',
  },
  allDay: 'all day',
  range: (from, to) => `from ${from} to ${to}`,
  and: ' and ',
  midnight: 'midnight',
  am: 'a.m.',
  pm: 'p.m.',
  restricted: (when, hours) => `${capital[when]} you can’t go out ${hours}.`,
  restrictedZone: (when, hours) =>
    `${capital[when]} you can’t ride in the restricted area ${hours}.`,
  free: (when) => `${capital[when]} your plate can go out.`,
  weekend: (when) => `${capital[when]} there is no pico y placa.`,
  holiday: (when) => `${capital[when]} is a holiday: no pico y placa.`,
  suspended: (when) => `${capital[when]} it is suspended.`,
  exempt: 'Motorcycles have no pico y placa.',
  other: 'No plate digits, but there are time and area limits.',
  unconfirmed: (when) =>
    `${capital[when]}: unconfirmed. Check the source before going out.`,
  unconfirmedHoliday: (when) =>
    `${capital[when]} is a holiday and the source doesn’t say if it applies. Unconfirmed.`,
  noPlate: 'Add your bike’s plate to know if you can go out.',
  addPlate: 'Add the plate',
  addBike: 'Add bike',
  digits: (when, digits) => `${capital[when]} it restricts ${digits}.`,
  counts: {
    first: (digit) =>
      `For motorcycles the first number of the plate counts. Yours is ${digit}.`,
    last: (digit) =>
      `The last number of the plate counts, not the final letter. Yours is ${digit}.`,
  },
  cities: 'Your cities',
  citiesHint:
    'Only cities with an official source we could read are listed. If yours is missing, check with your city hall.',
  registered: 'Where is your bike registered?',
  registeredHint: 'Until you choose, we show the longest hours.',
  appliesTo: 'Which motorcycles it covers',
  exemptions: 'Exemptions',
  limits: 'Other limits for motorcycles',
  passenger: 'Passenger',
  sources: 'Sources',
  validity: {
    norm: (day) => `In force until ${day}.`,
    review: (day) =>
      `We found no current end date. We consider it confirmed until ${day}.`,
    expired: (day) =>
      `Unconfirmed: the last thing we could verify runs until ${day}.`,
  },
  consulted: (day) => `Checked on ${day}.`,
  disclaimer:
    'Rules change without notice. Confirm with the source: city hall and traffic officers have the last word.',
  reminders: {
    title: 'Pico y placa alerts',
    evening: 'The evening before',
    eveningHint: 'At 7:00 p.m., Colombia time',
    morning: 'In the morning',
    morningHint: 'Half an hour before it starts',
    restricted: (when, city, hours) =>
      `${capital[when]} you can’t go out in ${city} ${hours}`,
    restrictedZone: (when, city, hours) =>
      `${capital[when]} you can’t ride in the restricted area of ${city} ${hours}`,
    unconfirmed: (when, city) =>
      `${capital[when]} there may be pico y placa in ${city}, unconfirmed. Check the source`,
    expiring: (city) =>
      `From tomorrow we have no confirmed pico y placa for ${city}. Check the source`,
  },
}
