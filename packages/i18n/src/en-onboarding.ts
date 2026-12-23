import type { esOnboarding } from './es-onboarding.ts'

export const enOnboarding: typeof esOnboarding = {
  allow: 'Allow',
  continue: 'Continue',
  skip: 'Not now',
  openSettings: 'Open settings',
  done: 'Done',
  stepOf: (step: number, total: number) => `Step ${step} of ${total}`,
  locationTitle: 'Your location',
  locationBody:
    'Rodada uses GPS to draw your route and work out distance and speed. It works without mobile data.',
  backgroundTitle: 'Record with the screen off',
  backgroundBody:
    'Rodada collects your location to record your route even when the app is closed or not in use, only while you record a ride. The route is stored on your phone. Choose “Allow all the time”.',
  backgroundIos:
    'Rodada uses your location in the background only while you record a ride, and the route is stored on your phone. Choose “Always” to keep recording with the screen off.',
  notificationsTitle: 'Recording notification',
  notificationsBody:
    'While you record you’ll see a pinned notification. It keeps the system from closing Rodada mid-ride.',
  deniedBody:
    'The permission is blocked. Turn it on in Rodada’s settings and come back.',
  batteryTitle: 'Keep your phone from closing Rodada',
  batteryBody:
    'Some brands close background apps to save battery. Set this up once:',
  batteryOptimized: 'Battery saving can still close Rodada.',
  batteryUnrestricted: 'Rodada has no battery restrictions.',
  batteryStepIgnoreOptimizations:
    'Turn off battery optimization: choose “Allow” or “Unrestricted”.',
  batteryStepAppBattery: 'Under the app’s Battery, choose “Unrestricted”.',
  batteryStepXiaomiAutostart: 'Turn on Autostart for Rodada.',
  batteryStepXiaomiSaver: 'Under Battery saver, choose “No restrictions”.',
  batteryStepXiaomiLock:
    'In recent apps, long-press Rodada and tap the lock to pin it.',
  batteryStepSamsungSleeping:
    'Under Battery › Background usage limits, remove Rodada from “Sleeping apps” and “Deep sleeping apps”.',
  batteryStepHuaweiLaunch:
    'Under App launch, turn off “Manage automatically” and leave all three options on.',
  batteryStepOppoAutostart:
    'Allow auto-launch and background activity for Rodada.',
  batteryStepVivoBackground:
    'Allow high background power consumption for Rodada.',
  batteryStepMotorola: 'Under Battery, choose “Unrestricted” for Rodada.',
  batteryHelp: 'More help for your brand',
}
