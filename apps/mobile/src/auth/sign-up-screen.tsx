import { useState } from 'react'
import { TextField } from '../components/ui/text-field'
import { strings } from '../i18n/strings'
import { AuthForm, AuthLink } from './auth-form'
import { signUp } from './session'

export function SignUpScreen() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  return (
    <AuthForm
      submitLabel={strings.account.signUp}
      submit={() =>
        signUp({ name: name.trim(), email: email.trim(), password })
      }
      footer={
        <AuthLink label={strings.account.haveAccount} to='/account/sign-in' />
      }
    >
      <TextField
        label={strings.account.displayName}
        value={name}
        onChangeText={setName}
        autoComplete='name'
        textContentType='name'
      />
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
