import { strings } from '../i18n/strings'
import { chosenPalettes } from '../theme/native-palette'
import { bikeTile } from './bike-tile'
import { loadBikeContent } from './content'
import { dailyTimeline } from './timeline'

const MAX_ROWS = 2

const sent = { fingerprint: '' }

export const refreshWidget = async () => {
  const contentOn = await loadBikeContent()
  const palettes = chosenPalettes()
  const now = new Date()
  const entries = dailyTimeline(now, (day) => {
    const content = contentOn(day)
    return {
      title: content.title,
      detail: content.detail,
      rows: content.rows.slice(0, MAX_ROWS),
      ride: strings.home.actions.ride,
      palettes,
    }
  })
  const fingerprint = JSON.stringify([
    now.toDateString(),
    entries.map((entry) => entry.props),
  ])
  if (fingerprint === sent.fingerprint) return
  bikeTile.updateTimeline(entries)
  sent.fingerprint = fingerprint
}
