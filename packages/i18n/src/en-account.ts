import type { esAccount } from './es-account.ts'

export const enAccount: typeof esAccount = {
  title: 'Account',
  settingsEntry: 'Account and sync',
  signedOutHint:
    'Without an account everything stays on your phone. Create one to back up your rides.',
  signIn: 'Sign in',
  signUp: 'Create account',
  signOut: 'Sign out',
  signOutTitle: 'Sign out?',
  signOutBody:
    'Your rides stay on this phone. Anything not synced yet uploads when you sign in again.',
  email: 'Email',
  password: 'Password',
  passwordHint: 'At least 8 characters',
  displayName: 'Name',
  haveAccount: 'I already have an account',
  noAccount: 'Create a new account',
  errors: {
    invalidCredentials: 'Wrong email or password.',
    emailTaken: 'An account with that email already exists.',
    invalidInput:
      'Check your details: a valid email and a password of 8 characters or more.',
    offline: "Can't reach the server. Try again.",
    unknown: 'Something went wrong. Try again.',
  },
  sync: {
    title: 'Sync',
    pending: 'Pending',
    lastSync: 'Last sync',
    never: 'Never',
    syncNow: 'Sync now',
    status: {
      idle: 'Up to date',
      syncing: 'Syncing…',
      offline: 'Offline, will retry',
      error: 'Some items failed, will retry',
    },
    items: { bikes: 'bikes', rides: 'rides', photos: 'photos' },
  },
}
