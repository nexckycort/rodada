import { create } from 'zustand'
import { authClient } from './auth-client'
import { type AuthErrorKey, type AuthFailure, authErrorKey } from './errors'

export type SessionUser = {
  readonly id: string
  readonly email: string
  readonly name: string
}

export type SessionStatus = 'loading' | 'signedOut' | 'signedIn'

export const useSession = create(() => ({
  status: 'loading' as SessionStatus,
  user: null as SessionUser | null,
  token: null as string | null,
}))

export class AuthError extends Error {
  constructor(readonly key: AuthErrorKey) {
    super(key)
  }
}

export const signIn = (input: { email: string; password: string }) =>
  settle(authClient.signIn.email(input))

export const signUp = (input: {
  email: string
  password: string
  name: string
}) => settle(authClient.signUp.email(input))

export const signOut = async () => {
  await authClient.signOut().catch(() => null)
  useSession.setState({ status: 'signedOut', user: null, token: null })
}

export const expireSession = async () => {
  await signOut()
  authClient.$store.notify('$sessionSignal')
}

const settle = async (request: Promise<{ error: AuthFailure | null }>) => {
  const result = await request.catch(() => ({ error: { status: 0 } }))
  if (result.error) throw new AuthError(authErrorKey(result.error))
}
