import type { esAccount } from './es-account.ts'

export const enAccount: typeof esAccount = {
  title: 'Account',
  settingsEntry: 'Account and sync',
  signedOutHint:
    'The whole app works without an account. Create one to back up your rides and your bike, and get them back on another phone.',
  signIn: 'Sign in',
  signUp: 'Create account',
  signOut: 'Sign out',
  signOutTitle: 'Sign out?',
  signOutBody:
    'Your rides and your bike stay on this phone. Anything not synced yet uploads when you sign in again.',
  email: 'Email',
  password: 'Password',
  passwordHint: 'At least 8 characters',
  displayName: 'Name',
  haveAccount: 'I already have an account',
  noAccount: 'Create a new account',
  forgotPassword: 'I forgot my password',
  resetHint: "We'll send a 6-digit code to your account's email.",
  sendCode: 'Send code',
  code: 'Code',
  codeSent: (email) =>
    `If ${email} has an account, the code arrives in a minute. It expires in 10.`,
  newPassword: 'New password',
  changePassword: 'Change password',
  deleteAccount: 'Delete account',
  deleteBody:
    "We'll delete your account, rides, bike and photos from the server. This can't be undone. What's on this phone stays here.",
  deleteConfirm: 'Delete forever',
  errors: {
    invalidCode: 'The code is wrong or expired. Ask for a new one.',
    invalidCredentials: 'Wrong email or password.',
    emailTaken: 'An account with that email already exists.',
    invalidInput:
      'Check your details: a valid email and a password of 8 characters or more.',
    offline: "Can't reach the server. Try again.",
    unknown: 'Something went wrong. Try again.',
  },
  sync: {
    title: 'Backup',
    pending: 'Not backed up',
    nothingPending: 'Nothing, all backed up',
    lastSync: 'Last backup',
    never: 'Never',
    syncNow: 'Back up now',
    status: {
      idle: 'Up to date',
      syncing: 'Syncing…',
      offline: 'Offline, will retry',
      error: 'Some items failed, will retry',
    },
    items: {
      rides: (count) => `${count} ${count === 1 ? 'ride' : 'rides'}`,
      photos: (count) => `${count} ${count === 1 ? 'photo' : 'photos'}`,
      garage: (count) =>
        `${count} ${count === 1 ? 'bike record' : 'bike records'}`,
      bikes: (count) => `${count} ${count === 1 ? 'bike' : 'bikes'}`,
    },
  },
}
