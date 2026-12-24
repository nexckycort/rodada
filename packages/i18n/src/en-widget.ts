import type { esWidget } from './es-widget.ts'

export const enWidget: typeof esWidget = {
  title: 'Motorcycle widget',
  entryHint: 'What is next and the ride button on your home screen',
  addByHand:
    'Touch and hold your home screen, tap Widgets and look for Rodada.',
  addByHandIos:
    'Touch and hold your home screen, tap Edit, then Add Widget, and look for Rodada.',
  noBike: 'Tap to start',
  addDate: 'Add the date',
  activityStale: 'No recent data. Tap to check.',
}
