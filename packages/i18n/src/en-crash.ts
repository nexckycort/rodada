import type { esCrash } from './es-crash.ts'

export const enCrash: typeof esCrash = {
  title: 'Crash detection',
  beta: 'BETA',
  entryHint: 'An alarm if your phone notices a hard hit and you stay still',
  intro:
    'While you record, your phone looks for a hard hit, a sudden stop and 20 seconds without moving. If all three happen, an alarm sounds and you have 60 seconds to say you are fine.',
  honest:
    'It is being tested. It can miss a crash, and it can sound when nothing happened. It does not replace SOS or the people you ride with, and we cannot promise that help will come.',
  enable: 'Look for crashes while I record',
  battery: 'Uses a little more battery.',
  unavailable:
    'This phone does not have the motion sensor it needs, so it does not work here.',
  notifications: {
    title: 'Notifications are off',
    body: 'Without them the alarm sounds, but you cannot stop it from the lock screen.',
    allow: 'Allow notifications',
    openSettings: 'Open settings',
  },
  after: {
    title: 'If you do not answer in 60 seconds',
    sound:
      'The alarm keeps sounding for up to 15 minutes for whoever is near, and shows the name and phone of your first contact, also on the lock screen.',
    emails: (count: number) =>
      count === 1
        ? 'We email 1 contact with your last location.'
        : `We email ${count} contacts with your last location.`,
    emailLimits:
      'It needs internet. Without signal we keep trying for 6 hours. An email can be seen late or land in spam.',
    noEmails:
      'We do not tell anyone: none of your contacts has an email. Add one so we can write to them.',
    signedOut:
      'We do not tell anyone: to write to your contacts you need to sign in.',
    noServer:
      'We do not tell anyone automatically. A text message with your location is left ready for you or someone near to send.',
    noSms:
      'Rodada does not send texts or call by itself: the phone does not allow it.',
    contacts: 'See my contacts',
    signIn: 'Sign in',
  },
  test: {
    title: 'Try it',
    body: 'It sounds just like the real one, at full volume and with the countdown. It does not tell anyone.',
    button: 'Try the alarm',
  },
  limits: {
    title: 'What it cannot do',
    slow: 'It does not count crashes under 25 km/h (15 mph) or without GPS, like in a tunnel.',
    phone:
      'If the phone comes off while riding and stays on the road, it looks just like a crash.',
    recording:
      'It only works while you record. If the phone closes Rodada, it stops looking.',
    ios: 'On iPhone, with the screen off it sounds like a notification: silent mode or a Focus can mute it.',
    android:
      'On Android it sounds like the alarm clock, even on silent. “Do not disturb” can mute it if it blocks alarms.',
  },
  calibrate: {
    title: 'Help improve it',
    enable: 'Save the hits on this phone',
    hint: 'We save what the sensor measured in each hard hit, your speed, the phone model and whether it was a false alarm. No places and no map. It stays here unless you share it.',
    count: (count: number) =>
      count === 0
        ? 'No hits saved yet.'
        : count === 1
          ? '1 hit saved'
          : `${count} hits saved`,
    export: 'Share file',
    exportError: 'We could not create the file. Try again.',
    delete: 'Delete the hits',
    deleteTitle: 'Delete the saved hits?',
  },
  fine: 'I’m fine',
  alarm: {
    counting: 'Are you OK?',
    countingBody:
      'Your phone noticed a hard hit. Tap the button to stop the alarm.',
    seconds: (seconds: number) => `${seconds} seconds left`,
    testing: 'Test: it does not tell anyone',
    expired: 'Someone may be hurt',
    expiredBody:
      'This person was on a motorcycle, took a hard hit and did not answer. If you are near, help them and call emergency services.',
    testExpired: 'This is how it would be',
    testExpiredBody:
      'In a real crash the alarm would keep sounding here and we would do what the previous screen says.',
    callContact: (name: string) => `Call ${name}`,
    none: 'We did not tell anyone. Use the buttons to ask for help.',
    sending: 'Writing to your contacts…',
    retrying: 'We could not write to your contacts yet. Still trying.',
    signedOut:
      'We could not write to your contacts because nobody is signed in.',
    sent: 'We emailed your contacts. We do not know if they have seen it.',
    partial: 'We emailed only some of your contacts.',
    refused: 'The server did not send the alert to your contacts.',
    idle: 'There is no alarm',
    back: 'Go back',
  },
  answered: {
    title: 'Glad you are fine',
    body: 'What happened? Your answer is saved with the hit on this phone.',
    falseAlarm: 'It was a false alarm',
    fell: 'I did fall',
    skip: 'Rather not say',
  },
  notice: {
    channel: 'Crash alarm',
    countingTitle: 'Are you OK?',
    countingBody: 'We noticed a hard hit. Tap “I’m fine” within 60 seconds.',
    expiredTitle: 'Someone may be hurt',
    expiredBody:
      'They were on a motorcycle and did not answer. Help them and call emergency services.',
    expiredBodyWith: (name: string, phone: string) =>
      `They were on a motorcycle and did not answer. Help them and call emergency services. Contact: ${name}, ${phone}.`,
    testTitle: 'Alarm test',
    testBody: 'This is a test. It does not tell anyone.',
    testExpiredBody: 'The countdown ended. We did not tell anyone.',
  },
}
