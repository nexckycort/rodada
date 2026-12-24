import type { esCommon } from './es-common.ts'

export const enCommon: typeof esCommon = {
  save: 'Save',
  pickDate: 'Pick the date',
  cancel: 'Cancel',
  delete: 'Delete',
  edit: 'Edit',
  done: 'Done',
  retry: 'Retry',
  close: 'Close',
  back: 'Back',
  loadError: "We couldn't load the data.",
  notFound: "We couldn't find what you're looking for.",
  tabs: {
    home: 'Home',
    rides: 'Rides',
    bike: 'Vehicle',
    more: 'More',
  },
  map: {
    attribution: '© OpenFreeMap © OpenStreetMap',
    noSignal: 'Offline: the map may not load, your track will.',
  },
}
