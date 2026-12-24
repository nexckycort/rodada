import { strings } from '../i18n/strings'
import { AuthError } from './session'

export const authErrorText = (error: Error | null) =>
  strings.account.errors[error instanceof AuthError ? error.key : 'unknown']
