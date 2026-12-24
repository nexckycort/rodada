import { requestWidgetUpdate } from 'react-native-android-widget'
import { renderWidget, WIDGET_NAME } from './render-widget'

export const refreshWidget = () =>
  requestWidgetUpdate({ widgetName: WIDGET_NAME, renderWidget })
