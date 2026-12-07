import { type ApiClientOptions, makeApiClient } from '@rodada/api-client'
import { apiBaseUrl, authClient } from '../auth/auth-client'
import { sessionTokenFromCookie } from '../auth/session-token'

export const apiOptions: ApiClientOptions = {
  baseUrl: apiBaseUrl,
  headers: async () => {
    const token = sessionTokenFromCookie(await authClient.getCookie())
    return token === null ? undefined : { authorization: `Bearer ${token}` }
  },
}

export const api = makeApiClient(apiOptions)
