import type { esCar } from './es-car.ts'

export const enCar: typeof esCar = {
  stopFollowing: 'Leave route',
  noRoutes: 'No routes yet. Save them on your phone.',
  finishTitle: 'Finish the ride?',
  finishBody: 'We save it in your history.',
  keepRiding: 'Keep recording',
  allowOnPhone: 'Accept the permission on your phone.',
  needsPhone:
    'Open Rodada on your phone to start, or allow location all the time.',
  searching: 'Finding the route…',
  notFound: "We couldn't find that place.",
  noPlanning: "Pick a saved route. We can't search for places here.",
  testDrive: 'Test drive. Nothing is recorded.',
  rideChannel: 'Recording from Android Auto',
  turnChannel: 'Directions on Android Auto',
  time: 'Time',
}
