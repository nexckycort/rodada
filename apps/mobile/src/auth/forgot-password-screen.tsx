import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Text } from 'react-native'
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { ScreenTitle, ScrollScreen } from '../components/ui/screen'
import { TextField } from '../components/ui/text-field'
import { font } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { createStyles } from '../theme/use-theme'
import { AuthForm } from './auth-form'
import { authErrorText } from './error-text'
import { requestPasswordCode, resetPassword } from './session'

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState('')
  const request = useMutation({ mutationFn: requestPasswordCode })
  if (request.isSuccess) return <NewPasswordForm email={request.variables} />
  return (
    <RequestCodeForm
      email={email}
      onChangeEmail={setEmail}
      sending={request.isPending}
      error={request.error}
      onSend={() => request.mutate(email.trim())}
    />
  )
}

function RequestCodeForm({
  email,
  onChangeEmail,
  sending,
  error,
  onSend,
}: {
  email: string
  onChangeEmail: (email: string) => void
  sending: boolean
  error: Error | null
  onSend: () => void
}) {
  const styles = useStyles()
  return (
    <ScrollScreen edges='bottom'>
      <ScreenTitle>{strings.account.forgotPassword}</ScreenTitle>
      <Card>
        <Text style={styles.body}>{strings.account.resetHint}</Text>
        <TextField
          label={strings.account.email}
          value={email}
          onChangeText={onChangeEmail}
          autoCapitalize='none'
          autoComplete='email'
          keyboardType='email-address'
          textContentType='emailAddress'
        />
        {error ? (
          <Text accessibilityRole='alert' style={styles.error}>
            {authErrorText(error)}
          </Text>
        ) : null}
      </Card>
      <Button size='lg' disabled={sending || email === ''} onPress={onSend}>
        {sending ? <ButtonSpinner /> : null}
        <ButtonText>{strings.account.sendCode}</ButtonText>
      </Button>
    </ScrollScreen>
  )
}

function NewPasswordForm({ email }: { email: string }) {
  const styles = useStyles()
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  return (
    <AuthForm
      title={strings.account.forgotPassword}
      submitLabel={strings.account.changePassword}
      submit={() => resetPassword({ email, otp: otp.trim(), password })}
    >
      <Text style={styles.body}>{strings.account.codeSent(email)}</Text>
      <TextField
        label={strings.account.code}
        value={otp}
        onChangeText={setOtp}
        autoComplete='one-time-code'
        keyboardType='number-pad'
        textContentType='oneTimeCode'
        maxLength={6}
      />
      <TextField
        label={strings.account.newPassword}
        placeholder={strings.account.passwordHint}
        value={password}
        onChangeText={setPassword}
        autoComplete='new-password'
        textContentType='newPassword'
        secureTextEntry
      />
    </AuthForm>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.foreground },
  error: { ...font.label, color: colors.destructive },
}))
