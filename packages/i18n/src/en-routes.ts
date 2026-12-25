import type { esRoutes } from './es-routes.ts'

export const enRoutes: typeof esRoutes = {
  title: 'Routes',
  untitled: 'Route',
  entryHint: 'Save routes and follow them without signal',
  import: 'Import GPX',
  importHint:
    "Choose a route from another app to follow it. It won't be added to your history.",
  importEmpty: "That file doesn't have a route we can follow.",
  importError: "Couldn't read the file. Try again.",
  imported: (routes) => `We saved ${routes} routes`,
  empty: 'No routes yet',
  emptyHint:
    'Import a GPX, or open one of your rides and save it as a route to repeat it.',
  fromRide: 'Save as route',
  fromRideError: "This ride isn't long enough for a route.",
  distance: 'Distance',
  climb: 'Climb',
  descent: 'Descent',
  loose:
    "This file only has places, not the road. We show the straight line between them and don't warn when you leave it.",
  follow: 'Follow',
  followError: "Couldn't open the route. Try again.",
  followHint:
    "Works without signal and with the screen off. Alerts use your phone's notifications and vibration.",
  otherApp: 'Open in Google Maps or Waze',
  otherAppTitle: 'Which app do you want to use?',
  otherAppBody:
    'Google Maps goes through several points of your route; Waze only takes you to the end. If you are recording, the ride keeps going.',
  pick: 'Follow a route',
  stop: 'Stop following the route',
  rename: 'Rename',
  name: 'Route name',
  share: 'Share GPX',
  shareError: "Couldn't share the route.",
  hideEndsTitle: 'Hide start and end?',
  hideEndsBody:
    "We remove 300 m at each end so it doesn't show where you live.",
  hideEnds: 'Hide',
  shareWhole: 'Share all of it',
  delete: 'Delete route',
  deleteTitle: 'Delete this route?',
  deleteBody: 'Your rides are not deleted.',
  status: {
    ready: 'Start recording to follow it',
    atStart: "You're on the route. Go and follow the line",
    approaching: (distance, direction) =>
      `The route is ${distance} away, to the ${direction}`,
    onRoute: (distance) => `${distance} to go`,
    onRouteWithTime: (distance, time) => `${distance} to go · about ${time}`,
    offRoute: (distance, direction) =>
      `You left the route. It's ${distance} away, to the ${direction}`,
    wrongWay: "You're going the wrong way",
    arrived: 'You reached the end of the route',
  },
  directions: [
    'north',
    'northeast',
    'east',
    'southeast',
    'south',
    'southwest',
    'west',
    'northwest',
  ],
  alerts: {
    channel: 'Route alerts',
    joined: "You're on the route",
    left: 'You left the route',
    returned: "You're back on the route",
    wrongWay: "You're going the wrong way",
    arrived: 'You reached the end of the route',
  },
}
