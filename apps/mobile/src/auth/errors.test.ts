import { describe, expect, test } from 'bun:test'
import { authErrorKey } from './errors'

describe('authErrorKey', () => {
  test('maps Better Auth failures to messages', () => {
    expect(authErrorKey({ status: 0 })).toBe('offline')
    expect(
      authErrorKey({ status: 401, code: 'INVALID_EMAIL_OR_PASSWORD' })
    ).toBe('invalidCredentials')
    expect(
      authErrorKey({
        status: 422,
        code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
      })
    ).toBe('emailTaken')
    expect(authErrorKey({ status: 400, code: 'PASSWORD_TOO_SHORT' })).toBe(
      'invalidInput'
    )
    expect(authErrorKey({ status: 400, code: 'INVALID_OTP' })).toBe(
      'invalidCode'
    )
    expect(authErrorKey({ status: 400, code: 'INVALID_PASSWORD' })).toBe(
      'invalidCredentials'
    )
    expect(authErrorKey({ status: 500 })).toBe('unknown')
  })
})
