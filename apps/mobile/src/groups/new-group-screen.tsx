import { useMutation } from '@tanstack/react-query'
import { randomUUID } from 'expo-crypto'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Text } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ScrollScreen } from '../components/ui/screen'
import { SwitchRow } from '../components/ui/switch-row'
import { TextField } from '../components/ui/text-field'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { currentPosition } from '../map/current-position'
import { createStyles } from '../theme/use-theme'
import { AccountGate } from './account-gate'
import { groupErrorText } from './error-text'
import { createGroup } from './group-store'
import { ReplacesNotice } from './replaces-notice'

const MAX_LENGTH = 60

export function NewGroupScreen() {
  return (
    <ScrollScreen edges='bottom'>
      <AccountGate>
        <NewGroupForm />
      </AccountGate>
    </ScrollScreen>
  )
}

class NoPositionError extends Error {}

function NewGroupForm() {
  const styles = useStyles()
  const { dismissTo } = useRouter()
  const [id] = useState(randomUUID)
  const [name, setName] = useState('')
  const [meeting, setMeeting] = useState('')
  const [here, setHere] = useState(false)
  const place = meeting.trim()
  const { mutate, isPending, error } = useMutation({
    networkMode: 'always',
    mutationFn: async () =>
      createGroup(id, {
        name: name.trim(),
        meetingPoint:
          place === ''
            ? null
            : { name: place, position: here ? await whereIAm() : null },
      }),
    onSuccess: () => dismissTo('/group'),
  })
  return (
    <>
      <Card>
        <TextField
          label={strings.groups.form.name}
          placeholder={strings.groups.form.namePlaceholder}
          maxLength={MAX_LENGTH}
          value={name}
          onChangeText={setName}
        />
        <TextField
          label={strings.groups.form.meeting}
          placeholder={strings.groups.form.meetingPlaceholder}
          maxLength={MAX_LENGTH}
          value={meeting}
          onChangeText={setMeeting}
        />
        {place === '' ? null : (
          <SwitchRow
            label={strings.groups.form.here}
            hint={strings.groups.form.hereHint}
            value={here}
            onChange={setHere}
          />
        )}
      </Card>
      <Text style={styles.hint}>{strings.groups.privacy}</Text>
      <ReplacesNotice />
      {error ? (
        <Text accessibilityRole='alert' style={styles.error}>
          {error instanceof NoPositionError
            ? strings.groups.form.noPosition
            : groupErrorText(error)}
        </Text>
      ) : null}
      <Button
        size='xl'
        disabled={isPending || name.trim() === ''}
        onPress={() => mutate()}
      >
        {isPending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.groups.form.submit}</ButtonText>
      </Button>
    </>
  )
}

const whereIAm = async () => {
  const { lat, lon } = await currentPosition().catch(() => {
    throw new NoPositionError()
  })
  return { lat, lon }
}

const useStyles = createStyles((colors) => ({
  hint: { ...font.label, color: colors.mutedForeground },
  error: { ...font.body, color: colors.destructive },
}))
