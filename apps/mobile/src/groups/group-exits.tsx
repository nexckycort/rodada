import { Alert, View } from 'react-native'
import { Button, ButtonText } from '../components/ui/button'
import { space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { exitGroup } from './group-store'
import { useOrganizes } from './use-organizes'

export function GroupExits() {
  const styles = useStyles()
  const organizes = useOrganizes()
  return (
    <View style={styles.exits}>
      <Button variant='outline' onPress={confirmLeave}>
        <ButtonText>{strings.groups.leave}</ButtonText>
      </Button>
      {organizes ? (
        <Button variant='destructive' onPress={confirmEnd}>
          <ButtonText>{strings.groups.end}</ButtonText>
        </Button>
      ) : null}
    </View>
  )
}

const confirmLeave = () =>
  Alert.alert(strings.groups.leaveTitle, strings.groups.leaveBody, [
    { text: strings.common.cancel, style: 'cancel' },
    {
      text: strings.groups.leave,
      style: 'destructive',
      onPress: () => void exitGroup('leave'),
    },
  ])

const confirmEnd = () =>
  Alert.alert(strings.groups.endTitle, strings.groups.endBody, [
    { text: strings.common.cancel, style: 'cancel' },
    {
      text: strings.groups.end,
      style: 'destructive',
      onPress: () => void exitGroup('end'),
    },
  ])

const useStyles = createStyles(() => ({
  exits: { gap: space.sm, paddingTop: space.xl },
}))
