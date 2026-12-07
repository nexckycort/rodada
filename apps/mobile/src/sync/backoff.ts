export const BACKOFF = { baseMs: 5_000, maxMs: 15 * 60_000 } as const

export const backoffDelay = (attempt: number, random: () => number) => {
  const ceiling = Math.min(BACKOFF.maxMs, BACKOFF.baseMs * 2 ** attempt)
  return Math.round(ceiling / 2 + (random() * ceiling) / 2)
}
