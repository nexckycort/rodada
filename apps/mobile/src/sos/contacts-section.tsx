import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Alert, Text } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ListGroup, ListRow } from '../components/ui/list-row'
import { Section, SectionHeader } from '../components/ui/section'
import { TextField } from '../components/ui/text-field'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { hasBackend } from '../lib/backend'
import { createStyles } from '../theme/use-theme'
import {
  addContact,
  MAX_CONTACTS,
  removeContact,
  type SosContact,
  useSosContacts,
} from './contacts'
import { cleanEmail, cleanPhone } from './emergency'

export function ContactsSection() {
  const styles = useStyles()
  const contacts = useSosContacts((state) => state.contacts)
  return (
    <Section>
      <SectionHeader title={strings.sos.contacts} />
      {contacts.length > 0 ? (
        <ListGroup>
          {contacts.map((contact) => (
            <ContactRow key={contact.id} contact={contact} />
          ))}
        </ListGroup>
      ) : null}
      {contacts.length < MAX_CONTACTS ? <NewContact /> : null}
      <Text style={styles.muted}>
        {hasBackend ? strings.sos.privacyWithEmail : strings.sos.privacy}
      </Text>
    </Section>
  )
}

function ContactRow({ contact }: { contact: SosContact }) {
  const confirmDelete = () =>
    Alert.alert(strings.sos.deleteTitle(contact.name), undefined, [
      { text: strings.common.cancel, style: 'cancel' },
      {
        text: strings.common.delete,
        style: 'destructive',
        onPress: () => void removeContact(contact.id),
      },
    ])
  return (
    <ListRow
      icon={{ ios: 'person', android: 'person', web: 'person' }}
      title={contact.name}
      meta={[contact.phone, contact.email].filter(Boolean).join(' · ')}
    >
      <Button
        size='icon'
        variant='ghost'
        accessibilityLabel={strings.sos.deleteTitle(contact.name)}
        onPress={confirmDelete}
      >
        <ButtonIcon name={{ ios: 'trash', android: 'delete', web: 'delete' }} />
      </Button>
    </ListRow>
  )
}

function NewContact() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const valid = cleanPhone(phone)
  const validEmail = cleanEmail(email)
  const wrongEmail = email.trim() !== '' && validEmail === null
  const { mutate, isPending } = useMutation({
    networkMode: 'always',
    mutationFn: addContact,
    onSuccess: () => {
      setName('')
      setPhone('')
      setEmail('')
    },
    onError: () => Alert.alert(strings.sos.saveError),
  })
  return (
    <Card>
      <CardTitle>{strings.sos.add}</CardTitle>
      <TextField
        label={strings.sos.name}
        value={name}
        onChangeText={setName}
        autoCapitalize='words'
        maxLength={60}
      />
      <TextField
        label={strings.sos.phone}
        value={phone}
        onChangeText={setPhone}
        placeholder={strings.sos.phoneHint}
        keyboardType='phone-pad'
        maxLength={24}
      />
      {hasBackend ? (
        <TextField
          label={strings.sos.email}
          value={email}
          onChangeText={setEmail}
          placeholder={strings.sos.emailHint}
          keyboardType='email-address'
          autoCapitalize='none'
          autoCorrect={false}
          maxLength={254}
        />
      ) : null}
      <Button
        variant='secondary'
        disabled={
          isPending || name.trim() === '' || valid === null || wrongEmail
        }
        onPress={() =>
          valid === null
            ? undefined
            : mutate({
                name: name.trim(),
                phone: valid,
                ...(validEmail === null ? {} : { email: validEmail }),
              })
        }
      >
        <ButtonText>{strings.sos.save}</ButtonText>
      </Button>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  muted: { ...font.label, color: colors.mutedForeground },
}))
