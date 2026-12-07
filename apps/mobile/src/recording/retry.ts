import type { GpsSample } from '@rodada/core'

export const RETRY_DELAYS_MS = [250, 500, 1000, 2000, 4000]

export const MAX_PENDING_SAMPLES = 3600

export const withRetry = <T>(
  task: () => Promise<T>,
  delays: readonly number[],
  sleep: (ms: number) => Promise<void>
): Promise<T> =>
  task().catch((error: unknown) => {
    const delay = delays[0]
    if (delay === undefined) throw error
    return sleep(delay).then(() => withRetry(task, delays.slice(1), sleep))
  })

export const mergePending = (
  pending: readonly GpsSample[],
  incoming: readonly GpsSample[]
) =>
  [
    ...new Map(
      [...pending, ...incoming].map((sample) => [sample.t, sample])
    ).values(),
  ]
    .sort((a, b) => a.t - b.t)
    .slice(-MAX_PENDING_SAMPLES)
