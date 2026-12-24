import { requestPinWidget } from 'react-native-android-widget'
import { WIDGET_NAME } from './render-widget'

export const pinWidget = () => requestPinWidget({ widgetName: WIDGET_NAME })
