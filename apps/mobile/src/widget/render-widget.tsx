import { themes } from '@rodada/theme'
import type { WidgetInfo } from 'react-native-android-widget'
import { kmText } from '../garage/due-text'
import { groupGarage } from '../garage/records'
import { strings } from '../i18n/strings'
import { getActiveBike } from '../storage/bikes'
import { listGarage } from '../storage/garage'
import { savedThemePreference } from '../theme/preference'
import { BikeWidget } from './bike-widget'
import { widgetRows } from './rows'

export const WIDGET_NAME = 'Moto'

const HEADER_DP = 72

const ROW_DP = 42

export const renderWidget = async (info: WidgetInfo) => {
  const content = await loadContent(
    Math.max(1, Math.floor((info.height - HEADER_DP) / ROW_DP))
  )
  const preference = savedThemePreference()
  const draw = (name: keyof typeof themes) => (
    <BikeWidget
      colors={themes[preference === 'system' ? name : preference]}
      {...content}
    />
  )
  return { light: draw('light'), dark: draw('dark') }
}

const loadContent = async (limit: number) => {
  const bike = await getActiveBike()
  if (bike === null)
    return {
      title: strings.home.noBikeTitle,
      detail: strings.widget.noBike,
      rows: [],
    }
  const rows = widgetRows(
    bike,
    groupGarage(await listGarage(bike.id)),
    new Date()
  )
  return {
    title: [bike.brand, bike.model].filter(Boolean).join(' ') || bike.name,
    detail: kmText(bike.odometerKm),
    rows: rows.slice(0, limit),
  }
}
