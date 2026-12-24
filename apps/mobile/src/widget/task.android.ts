import { registerWidgetTaskHandler } from 'react-native-android-widget'
import { renderWidget } from './render-widget'

export const registerWidget = () =>
  registerWidgetTaskHandler(async (task) => {
    if (task.widgetAction !== 'WIDGET_DELETED')
      task.renderWidget(await renderWidget(task.widgetInfo))
  })
