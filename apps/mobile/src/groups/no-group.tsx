import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Text } from 'react-native'
import { Button, ButtonIcon, ButtonText } from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { ScrollScreen } from '../components/ui/screen'
import { SurfaceWash } from '../components/ui/surface-wash'
import { SymbolTile } from '../components/ui/symbol-tile'
import { TextField } from '../components/ui/text-field'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { formatCode, isCompleteCode, normalizeCode } from './code'
import { dismissGone, useGroup } from './group-store'

export function NoGroup() {
  const styles = useStyles()
  const { push } = useRouter()
  return (
    <ScrollScreen edges='bottom'>
      <LeavingNotice />
      <GoneNotice />
      <Card>
        <SurfaceWash />
        <SymbolTile
          name={{ ios: 'person.3.fill', android: 'groups', web: 'groups' }}
        />
        <CardTitle>{strings.groups.title}</CardTitle>
        <Text style={styles.body}>{strings.groups.intro}</Text>
        <Text style={styles.hint}>{strings.groups.privacy}</Text>
        <Button size='lg' onPress={() => push('/group/new')}>
          <ButtonIcon name={{ ios: 'plus', android: 'add', web: 'add' }} />
          <ButtonText>{strings.groups.create}</ButtonText>
        </Button>
      </Card>
      <CodeEntry />
    </ScrollScreen>
  )
}

function CodeEntry() {
  const { push } = useRouter()
  const [code, setCode] = useState('')
  const complete = isCompleteCode(code)
  const next = () => {
    if (complete)
      push({ pathname: '/group/[code]', params: { code: normalizeCode(code) } })
  }
  return (
    <Card>
      <CardTitle>{strings.groups.joinTitle}</CardTitle>
      <TextField
        label={strings.groups.code}
        placeholder={strings.groups.codePlaceholder}
        value={code}
        onChangeText={(text) => setCode(formatCode(text))}
        autoCapitalize='characters'
        autoComplete='off'
        autoCorrect={false}
        returnKeyType='go'
        onSubmitEditing={next}
      />
      <Button variant='outline' disabled={!complete} onPress={next}>
        <ButtonText>{strings.groups.next}</ButtonText>
      </Button>
    </Card>
  )
}

function LeavingNotice() {
  const styles = useStyles()
  const leaving = useGroup((state) => state.membership !== null)
  if (!leaving) return null
  return (
    <Card>
      <CardTitle>{strings.groups.leavingTitle}</CardTitle>
      <Text style={styles.body}>{strings.groups.leavingBody}</Text>
    </Card>
  )
}

function GoneNotice() {
  const styles = useStyles()
  const name = useGroup((state) => state.goneFrom)
  if (name === null) return null
  return (
    <Card>
      <CardTitle>{strings.groups.gone(name)}</CardTitle>
      <Text style={styles.body}>{strings.groups.goneBody}</Text>
      <Button variant='outline' onPress={dismissGone}>
        <ButtonText>{strings.common.done}</ButtonText>
      </Button>
    </Card>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.foreground },
  hint: { ...font.label, color: colors.mutedForeground },
}))
