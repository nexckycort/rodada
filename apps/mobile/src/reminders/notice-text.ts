import { documentLabel, serviceLabel } from '../garage/labels'
import { strings } from '../i18n/strings'
import { picoNoticeText } from '../pico-y-placa/text'
import type { NoticeItem } from './plan'

export const noticeText = (item: NoticeItem) => {
  const text = strings.garage.reminders
  if (item.type === 'odometer') return text.odometerNotice
  if (item.type === 'service') {
    const name = serviceLabel(item.kind, item.name)
    return item.due ? text.serviceDue(name) : text.serviceSoon(name)
  }
  if (item.type !== 'document') return picoNoticeText(item)
  const name = documentLabel(item.kind, item.name)
  if (item.daysLeft < 0) return text.documentExpired(name)
  return item.daysLeft === 0
    ? text.documentToday(name)
    : text.documentIn(name, item.daysLeft)
}
