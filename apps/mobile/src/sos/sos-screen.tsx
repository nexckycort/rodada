import { Text } from 'react-native'
import { Card, CardTitle } from '../components/ui/card'
import { ScrollScreen } from '../components/ui/screen'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { AlertButton, CallButton } from './actions'
import { useSosContacts } from './contacts'
import { ContactsSection } from './contacts-section'

export function SosScreen() {
  const styles = useStyles()
  const hasContacts = useSosContacts((state) => state.contacts.length > 0)
  return (
    <ScrollScreen edges='bottom'>
      <Card>
        <CardTitle>{strings.sos.alertTitle}</CardTitle>
        <Text style={styles.body}>
          {hasContacts ? strings.sos.alertHint : strings.sos.noContactsHint}
        </Text>
        {hasContacts ? <AlertButton /> : null}
        <CallButton />
      </Card>
      <ContactsSection />
    </ScrollScreen>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.foreground },
}))
