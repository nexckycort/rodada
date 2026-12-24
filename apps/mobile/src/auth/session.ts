import { create } from 'zustand'
import { exitGroup } from '../groups/group-store'
import { stopLiveShare } from '../live/live-share'
import { setKv } from '../storage/db'
import { SYNC_USER_KEY } from '../storage/sync'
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

export const requestPasswordCode = (email: string) =>
  settle(authClient.emailOtp.requestPasswordReset({ email }))

export const resetPassword = async (input: {
  email: string
  otp: string
  password: string
}) => {
  await settle(authClient.emailOtp.resetPassword(input))
  await signIn({ email: input.email, password: input.password })
}

export const deleteAccount = async (password: string) => {
  await settle(authClient.deleteUser({ password }))
  await setKv(SYNC_USER_KEY, null)
  await expireSession()
}

export const signOut = async () => {
  await Promise.all([stopLiveShare(), exitGroup('leave')]).catch(
    () => undefined
  )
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
