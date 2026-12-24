import type { esSos } from './es-sos.ts'

export const enSos: typeof esSos = {
  title: 'SOS',
  entryHint: 'Tell your contacts where you are if something happens',
  open: 'SOS: ask for help',
  alertTitle: 'Ask for help',
  alertHint:
    'Opens a text message with your location for your contacts. You send it. It needs cell signal, not data.',
  noContactsHint:
    'Add who to alert and you will have a message with your location one tap away.',
  alert: 'Alert my contacts',
  alertError: 'This phone cannot send text messages.',
  call: (number: string) => `Call ${number}`,
  callError: (number: string) =>
    `We could not open the phone app. Dial ${number}.`,
  message: (url: string, at: string) =>
    `I need help. I am on my motorcycle and this is my location (${at}): ${url}`,
  messageWithoutPosition:
    'I need help. I am on my motorcycle and my phone cannot find my location. Call me.',
  contacts: 'Who to alert',
  privacy: 'Your contacts are only stored on this phone.',
  privacyWithEmail:
    'Your contacts are saved on this phone. If you turn on crash detection, their emails go through our server only to write to them; we do not keep them there.',
  add: 'Add contact',
  name: 'Name',
  phone: 'Mobile phone',
  email: 'Email (optional)',
  emailHint: 'To tell them if we detect a crash',
  phoneHint: '+57 300 123 4567',
  save: 'Save contact',
  saveError: 'We could not save the contact. Try again.',
  deleteTitle: (name: string) => `Remove ${name}?`,
}
