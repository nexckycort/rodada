import type { esCommon } from './es-common.ts'

export const enCommon: typeof esCommon = {
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  edit: 'Edit',
  done: 'Done',
  retry: 'Retry',
  close: 'Close',
  loadError: "We couldn't load the data.",
  notFound: "We couldn't find what you're looking for.",
  tabs: {
    record: 'Record',
    history: 'History',
    bike: 'Bike',
    settings: 'Settings',
  },
  map: {
    attribution: '© OpenFreeMap © OpenStreetMap',
    noSignal: 'Offline: the map may not load, your track will.',
  },
}
