import { themes } from '@rodada/theme'
import type { WidgetInfo } from 'react-native-android-widget'
import { savedThemePreference } from '../theme/preference'
import { BikeWidget } from './bike-widget'
import { loadBikeContent } from './content'

export const WIDGET_NAME = 'Moto'

const HEADER_DP = 72

const ROW_DP = 42

export const renderWidget = async (info: WidgetInfo) => {
  const contentOn = await loadBikeContent()
  const content = contentOn(new Date())
  const limit = Math.max(1, Math.floor((info.height - HEADER_DP) / ROW_DP))
  const preference = savedThemePreference()
  const draw = (name: keyof typeof themes) => (
    <BikeWidget
      colors={themes[preference === 'system' ? name : preference]}
      title={content.title}
      detail={content.detail}
      rows={content.rows.slice(0, limit)}
    />
  )
  return { light: draw('light'), dark: draw('dark') }
}
