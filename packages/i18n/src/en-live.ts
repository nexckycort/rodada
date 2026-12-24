import type { esLive } from './es-live.ts'

export const enLive: typeof esLive = {
  button: 'Share location',
  chooseTitle: 'How do you want to share?',
  chooseBody:
    "Live, anyone with the link sees your name and where you are until you finish the ride, 12 hours at most. They don't need an account or the app.",
  now: 'Just where I am',
  live: 'Live',
  accountTitle: 'Sharing live needs an account',
  accountBody:
    'Your location travels over the internet to whoever opens the link. Sign in and come back: the ride keeps recording.',
  startError: "We couldn't start. Check your connection and try again.",
  message: (url: string) =>
    `I'm riding. See where I am, live, until I finish: ${url}`,
  banner: 'Sharing live',
  bannerWaiting: 'Live, waiting for signal',
  bannerStopping: 'Stopping…',
  bannerSignIn: 'The link is still on. Sign in to turn it off.',
  sendLink: 'Send link',
  stop: 'Stop sharing',
}
