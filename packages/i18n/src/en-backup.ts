import type { esBackup } from './es-backup.ts'

const count = (value: number, one: string, many: string) =>
  value === 0 ? [] : [`${value} ${value === 1 ? one : many}`]

export const enBackup: typeof esBackup = {
  title: 'Backup file',
  entryHint: 'Keep everything in a file of yours, no account',
  save: 'Save a copy',
  saveHint:
    'One file with your rides, routes, photos, bikes, maintenance, fuel and documents. Keep it in Drive, your email or anywhere you like.',
  saveButton: 'Create file',
  saveError: "Couldn't create the copy. Check there's free space.",
  last: (date) => `Last copy: ${date}`,
  never: "You haven't saved a copy yet.",
  restore: 'Restore a copy',
  restoreHint:
    'Choose the file on this phone. It adds to what you have: nothing is deleted and the most recent version always stays.',
  restoreButton: 'Choose file',
  restoreError: "Couldn't read the whole copy. Try again.",
  gpx: 'Bring rides from another app',
  gpxHint:
    "Export your routes as GPX from Strava, Relive, REVER or another app and choose them here. They don't change your bike's mileage.",
  gpxButton: 'Choose GPX files',
  gpxDone: (rides) =>
    rides === 0
      ? 'There were no new rides'
      : rides === 1
        ? 'We brought in 1 ride'
        : `We brought in ${rides} rides`,
  gpxSkipped:
    'We skipped files without times on their points and rides you already had.',
  gpxError: "Couldn't read the files. Try again.",
  notABackup: "That file isn't a Rodada copy.",
  restoredTitle: 'Copy restored',
  restored: (totals) =>
    totals.rides +
      totals.records +
      totals.bikes +
      totals.photos +
      totals.routes ===
    0
      ? 'You already had everything in that file.'
      : `We recovered ${[
          count(totals.rides, 'ride', 'rides'),
          count(totals.routes, 'route', 'routes'),
          count(totals.photos, 'photo', 'photos'),
          count(totals.bikes, 'bike', 'bikes'),
          count(totals.records, 'record', 'records'),
        ]
          .flat()
          .join(', ')}.`,
}
