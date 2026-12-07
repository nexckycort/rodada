import { useEffect } from 'react'
import { authClient } from './auth-client'
import { useSession } from './session'

export function SessionBridge() {
  const session = authClient.useSession()
  const user = session.data?.user ?? null
  const token = session.data?.session.token ?? null
  const status = user ? 'signedIn' : session.isPending ? 'loading' : 'signedOut'
  const id = user?.id ?? null
  const email = user?.email ?? null
  const name = user?.name ?? null
  useEffect(() => {
    useSession.setState({
      status,
      token,
      user: id === null ? null : { id, email: email ?? '', name: name ?? '' },
    })
  }, [status, token, id, email, name])
  return null
}
