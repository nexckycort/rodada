import { Card, CardTitle } from '../components/ui/card'
import { SwitchRow } from '../components/ui/switch-row'
import { strings } from '../i18n/strings'
import { setPicoYPlacaReminder, usePicoYPlacaSettings } from './settings'

export function ReminderSwitches() {
  const evening = usePicoYPlacaSettings((state) => state.evening)
  const morning = usePicoYPlacaSettings((state) => state.morning)
  return (
    <Card>
      <CardTitle>{strings.picoYPlaca.reminders.title}</CardTitle>
      <SwitchRow
        label={strings.picoYPlaca.reminders.evening}
        hint={strings.picoYPlaca.reminders.eveningHint}
        value={evening}
        onChange={(enabled) => void setPicoYPlacaReminder('evening', enabled)}
      />
      <SwitchRow
        label={strings.picoYPlaca.reminders.morning}
        hint={strings.picoYPlaca.reminders.morningHint}
        value={morning}
        onChange={(enabled) => void setPicoYPlacaReminder('morning', enabled)}
      />
    </Card>
  )
}
