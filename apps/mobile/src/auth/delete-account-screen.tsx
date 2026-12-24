import { useState } from 'react'
import { Text } from 'react-native'
import { TextField } from '../components/ui/text-field'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { AuthForm } from './auth-form'
import { deleteAccount } from './session'

export function DeleteAccountScreen() {
  const styles = useStyles()
  const [password, setPassword] = useState('')
  return (
    <AuthForm
      title={strings.account.deleteAccount}
      submitLabel={strings.account.deleteConfirm}
      submitVariant='destructive'
      submit={() => deleteAccount(password)}
    >
      <Text style={styles.body}>{strings.account.deleteBody}</Text>
      <TextField
        label={strings.account.password}
        value={password}
        onChangeText={setPassword}
        autoComplete='current-password'
        textContentType='password'
        secureTextEntry
      />
    </AuthForm>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.foreground },
}))
