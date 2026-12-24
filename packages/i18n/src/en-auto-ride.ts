import type { esAutoRide } from './es-auto-ride.ts'

export const enAutoRide: typeof esAutoRide = {
  title: 'Automatic start',
  entryHint: 'So you never forget to record or finish a ride',
  start: {
    title: 'When you set off',
    body: 'Your phone notices you left in a vehicle and Rodada reminds you to record. It does not keep the GPS on while it waits.',
    enable: 'Notice when I leave',
    ready: 'Ready. We are watching for your next departure.',
    failed: 'The phone did not let us turn it on. Try again.',
    retry: 'Try again',
    unavailable:
      'This phone does not have the Google services that notice when you leave in a vehicle. You need to tap Record here.',
  },
  mode: {
    title: 'What we do when we notice',
    options: { ask: 'Tell me', alone: 'Just record' },
    hints: {
      ask: 'Recommended. You get a notification and one tap starts recording. If you do not tap it, nothing is recorded.',
      alone:
        'It starts recording without asking, also when you are in a car or a bus. We tell you, and one tap says it is not a ride: in the first 10 minutes it is deleted; after that it is finished and saved. If the system does not let us start, you get the notification to do it yourself.',
    },
  },
  access: {
    continue: 'Continue',
    openSettings: 'Open settings',
    motion: {
      title: 'Physical activity permission',
      body: 'That is what Android calls it. We only use it to know you are in a vehicle. We do not read steps or workouts, and nothing leaves your phone.',
    },
    location: {
      title: 'Your location',
      body: 'We need it to record the route and to notice that you left.',
    },
    background: {
      title: 'Location all the time',
      body: 'You leave with Rodada closed, so the system asks for this permission. We use it to notice you left and to record the ride, and it stays on your phone. Choose “Allow all the time” or “Always”.',
    },
    notifications: {
      title: 'Notifications',
      body: 'Without them we cannot tell you that you left.',
    },
  },
  end: {
    title: 'When you arrive',
    enable: 'Finish by itself after 1 hour still',
    hint: 'We save everything, trim the wait and tell you. You can continue the same ride with one tap.',
  },
  limits: {
    title: 'Keep in mind',
    vehicles:
      'The phone cannot tell a motorcycle from a car or a bus. If you say it is not a ride, we stay quiet for 2 hours.',
    delay:
      'It can take several minutes to notice you left, or miss it. If the ride matters to you, tap Record before you go.',
    android:
      'If your phone closes apps to save battery, the notification may not arrive. Remove the restrictions for Rodada in Settings.',
    ios: 'On iPhone it notices once you are a few hundred meters away. If you close Rodada by swiping it up, it may stop noticing until you open it.',
  },
  notices: {
    channel: 'Automatic start and finish',
    askTitle: 'Out for a ride?',
    askBody: 'Tap to record this ride.',
    askDismiss: 'Not on my bike',
    startedTitle: 'We started recording your ride',
    startedBody: 'In a car or a bus? Tell us it is not a ride.',
    startedDismiss: 'Not a ride',
    endedTitle: 'We finished your ride',
    endedBody:
      'It had been still for 1 hour. It is saved. Tap to see it or keep recording.',
  },
  ended: {
    title: 'We finished it for you',
    body: 'It had been still for 1 hour. Still traveling? Continue the same ride; the wait becomes a stop.',
    keepGoing: 'Keep recording',
    error: 'We could not continue the ride. It is still saved.',
  },
}
