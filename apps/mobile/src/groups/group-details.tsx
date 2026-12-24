import type { MeetingPoint } from '@rodada/contracts'
import { Alert, Linking, Platform, Text } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ScreenTitle } from '../components/ui/screen'
import { font } from '../components/ui/tokens'
import { locale, strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import type { Membership } from './plan'

const timeFormat = new Intl.DateTimeFormat(locale, { timeStyle: 'short' })

export function GroupDetails({ group }: { group: Membership }) {
  const styles = useStyles()
  return (
    <Card>
      <ScreenTitle>{group.name}</ScreenTitle>
      <Text style={styles.hint}>
        {strings.groups.until(timeFormat.format(group.expiresAt))}
      </Text>
      {group.meetingPoint ? <Meeting point={group.meetingPoint} /> : null}
    </Card>
  )
}

function Meeting({ point }: { point: MeetingPoint }) {
  const styles = useStyles()
  const { name, position } = point
  return (
    <>
      <Text style={styles.body}>
        {`${strings.groups.meetingPoint}: ${name}`}
      </Text>
      {position ? (
        <Button
          variant='outline'
          onPress={() =>
            void Linking.openURL(
              directionsUrl(`${position.lat},${position.lon}`, name)
            ).catch(() => Alert.alert(strings.groups.directionsError))
          }
        >
          <ButtonIcon
            name={{
              ios: 'arrow.triangle.turn.up.right.diamond',
              android: 'directions',
              web: 'directions',
            }}
          />
          <ButtonText>{strings.groups.directions}</ButtonText>
        </Button>
      ) : null}
    </>
  )
}

const directionsUrl = (target: string, name: string) =>
  Platform.OS === 'ios'
    ? `maps://?daddr=${target}`
    : `geo:0,0?q=${target}(${encodeURIComponent(name)})`

const useStyles = createStyles((colors) => ({
  hint: { ...font.label, color: colors.mutedForeground },
  body: { ...font.body, color: colors.foreground },
}))
