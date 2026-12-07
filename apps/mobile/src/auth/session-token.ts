const SESSION_COOKIE =
  /(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=([^;]+)/

export const sessionTokenFromCookie = (cookie: string) => {
  const value = SESSION_COOKIE.exec(cookie)?.[1]
  return value === undefined ? null : decodeURIComponent(value)
}
