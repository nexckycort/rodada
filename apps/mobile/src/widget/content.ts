import { kmText } from '../garage/due-text'
import { groupGarage } from '../garage/records'
import { strings } from '../i18n/strings'
import { getActiveBike } from '../storage/bikes'
import { listGarage } from '../storage/garage'
import { type WidgetRow, widgetRows } from './rows'

export type BikeContent = {
  readonly title: string
  readonly detail: string
  readonly rows: readonly WidgetRow[]
}

export const loadBikeContent = async (): Promise<
  (today: Date) => BikeContent
> => {
  const bike = await getActiveBike()
  if (bike === null)
    return () => ({
      title: strings.home.noBikeTitle,
      detail: strings.widget.noBike,
      rows: [],
    })
  const garage = groupGarage(await listGarage(bike.id))
  return (today) => ({
    title: [bike.brand, bike.model].filter(Boolean).join(' ') || bike.name,
    detail: kmText(bike.odometerKm),
    rows: widgetRows(bike, garage, today),
  })
}
