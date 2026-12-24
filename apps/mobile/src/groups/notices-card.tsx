import { Text } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import {
  useEnableNotifications,
  useNotificationAccess,
} from '../reminders/queries'
import { createStyles } from '../theme/use-theme'

export function NoticesCard() {
  const styles = useStyles()
  const access = useNotificationAccess()
  const { mutate, isPending } = useEnableNotifications()
  if (access.data === undefined || access.data === 'granted') return null
  const current = access.data
  return (
    <Card>
      <CardTitle>{strings.groups.alerts.permissionTitle}</CardTitle>
      <Text style={styles.body}>{strings.groups.alerts.permissionBody}</Text>
      <Button
        variant='outline'
        disabled={isPending}
        onPress={() => mutate(current)}
      >
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.groups.alerts.permissionButton}</ButtonText>
      </Button>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.mutedForeground },
}))
