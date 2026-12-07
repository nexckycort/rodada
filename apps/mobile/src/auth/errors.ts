export type AuthErrorKey =
  | 'invalidCredentials'
  | 'emailTaken'
  | 'invalidInput'
  | 'offline'
  | 'unknown'

export type AuthFailure = {
  readonly code?: string | undefined
  readonly status: number
}

const EMAIL_TAKEN = new Set([
  'USER_ALREADY_EXISTS',
  'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
])

export const authErrorKey = (failure: AuthFailure): AuthErrorKey => {
  if (failure.status === 0) return 'offline'
  if (failure.code !== undefined && EMAIL_TAKEN.has(failure.code))
    return 'emailTaken'
  if (failure.status === 401 || failure.code === 'INVALID_EMAIL_OR_PASSWORD')
    return 'invalidCredentials'
  if (failure.status === 400 || failure.status === 422) return 'invalidInput'
  return 'unknown'
}
