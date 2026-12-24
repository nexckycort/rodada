import type { esOfflineMaps } from './es-offline-maps.ts'

export const enOfflineMaps: typeof esOfflineMaps = {
  title: 'Offline maps',
  entryHint: 'Keep the map of your area to ride without data',
  download: 'Save the map before you leave',
  hint: 'We download 40 km around where you are, with streets and names. Do it on Wi-Fi. Recording works without signal even if you save nothing.',
  downloadHere: 'Save this area',
  error: "We couldn't locate you. Turn on location and go outdoors.",
  saved: 'Saved areas',
  empty: "You haven't saved an area yet.",
  resume: 'Resume',
  deleteTitle: (name) => `Delete the map of ${name}?`,
  status: {
    downloading: (size, percent) => `Downloading ${percent}% · ${size}`,
    paused: (size, percent) => `Paused ${percent}% · ${size}`,
    ready: (size) => `Ready to use · ${size}`,
  },
}
