import { describe, expect, test } from 'bun:test'
import { sessionTokenFromCookie } from './session-token'

describe('sessionTokenFromCookie', () => {
  test('reads the signed session token Better Auth stored', () => {
    expect(
      sessionTokenFromCookie(
        'better-auth.session_data=abc; better-auth.session_token=tok.sig%3D'
      )
    ).toBe('tok.sig=')
  })

  test('reads the secure cookie used over https', () => {
    expect(
      sessionTokenFromCookie('__Secure-better-auth.session_token=tok.sig')
    ).toBe('tok.sig')
  })

  test('is null without a session', () => {
    expect(sessionTokenFromCookie('')).toBeNull()
  })
})
