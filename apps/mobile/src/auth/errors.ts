export type AuthErrorKey =
  | 'invalidCredentials'
  | 'emailTaken'
  | 'invalidCode'
  | 'invalidInput'
  | 'offline'
  | 'unknown'

export type AuthFailure = {
  readonly code?: string | undefined
  readonly status: number
}

const BAD_CODE = new Set(['INVALID_OTP', 'OTP_EXPIRED', 'TOO_MANY_ATTEMPTS'])

const BAD_PASSWORD = new Set(['INVALID_EMAIL_OR_PASSWORD', 'INVALID_PASSWORD'])

const EMAIL_TAKEN = new Set([
  'USER_ALREADY_EXISTS',
  'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
])

export const authErrorKey = (failure: AuthFailure): AuthErrorKey => {
  if (failure.status === 0) return 'offline'
  if (failure.code !== undefined && EMAIL_TAKEN.has(failure.code))
    return 'emailTaken'
  if (failure.code !== undefined && BAD_CODE.has(failure.code))
    return 'invalidCode'
  if (failure.code !== undefined && BAD_PASSWORD.has(failure.code))
    return 'invalidCredentials'
  if (failure.status === 401) return 'invalidCredentials'
  if (failure.status === 400 || failure.status === 422) return 'invalidInput'
  return 'unknown'
}
