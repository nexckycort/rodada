import type { Bike } from '@rodada/core'
import { File, Paths } from 'expo-file-system'
import { printToFileAsync } from 'expo-print'
import * as Sharing from 'expo-sharing'
import { formatMoney } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { formatDay } from '../papers/legal-status'
import { fileName } from '../share/file-name'
import { garageCosts, mainCurrency, total } from './costs'
import { isoDay } from './days'
import { kmText } from './due-text'
import { historyHtml } from './history-html'
import { serviceLabel } from './labels'
import type { Garage } from './records'

export const shareHistory = async (bike: Bike, garage: Garage) => {
  const name = [bike.brand, bike.model].filter(Boolean).join(' ') || bike.name
  const names = new Map(
    garage.plans.map((plan) => [plan.data.kind, plan.data.name] as const)
  )
  const costs = garageCosts(garage).filter(
    (cost) => cost.category === 'service'
  )
  const currency = mainCurrency(costs)
  const text = strings.garage.report
  const html = historyHtml({
    title: name,
    subtitle: [bike.plate, bike.year, kmText(bike.odometerKm)]
      .filter(Boolean)
      .join(' · '),
    headings: {
      date: strings.garage.fields.date,
      service: text.service,
      odometer: strings.garage.fields.odometer,
      workshop: strings.garage.fields.workshop,
      cost: strings.garage.fields.cost,
    },
    rows: garage.services.map(({ data }) => ({
      date: formatDay(isoDay(new Date(data.performedAt)), locale),
      service: [serviceLabel(data.kind, names.get(data.kind)), data.note]
        .filter(Boolean)
        .join(' · '),
      odometer: data.odometerKm === null ? '' : kmText(data.odometerKm),
      workshop: data.workshop ?? '',
      cost: data.cost ? formatMoney(data.cost, locale) : '',
    })),
    total:
      currency === null
        ? ''
        : `${text.total}: ${formatMoney(
            {
              amount: total(
                costs.filter((cost) => cost.amount.currency === currency)
              ),
              currency,
            },
            locale
          )}`,
    footer: text.footer(formatDay(isoDay(new Date()), locale)),
  })
  // Android's WebView can fail its first print after a cold start.
  const printed = await printToFileAsync({ html }).catch(() =>
    printToFileAsync({ html })
  )
  const file = new File(
    Paths.cache,
    `${fileName(`${text.file} ${bike.plate ?? name}`)}.pdf`
  )
  if (file.exists) file.delete()
  await new File(printed.uri).move(file)
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/pdf',
    dialogTitle: strings.garage.report.share,
    UTI: 'com.adobe.pdf',
  })
}
