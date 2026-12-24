import { useState } from 'react'
import { TextField } from '../components/ui/text-field'
import { strings } from '../i18n/strings'
import { AuthForm, AuthLink } from './auth-form'
import { signIn } from './session'

export function SignInScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  return (
    <AuthForm
      submitLabel={strings.account.signIn}
      submit={() => signIn({ email: email.trim(), password })}
      footer={
        <>
          <AuthLink
            label={strings.account.forgotPassword}
            to='/account/forgot'
          />
          <AuthLink label={strings.account.noAccount} to='/account/sign-up' />
        </>
      }
    >
      <TextField
        label={strings.account.email}
        value={email}
        onChangeText={setEmail}
        autoCapitalize='none'
        autoComplete='email'
        keyboardType='email-address'
        textContentType='emailAddress'
      />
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
