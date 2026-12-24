export const within = <T>(promise: Promise<T>, ms: number) => {
  const timer: { id?: ReturnType<typeof setTimeout> } = {}
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer.id = setTimeout(() => reject(new Error('timed-out')), ms)
    }),
  ]).finally(() => clearTimeout(timer.id))
}
