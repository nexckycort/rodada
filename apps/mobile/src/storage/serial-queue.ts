export const createSerialQueue = () => {
  const tail: { current: Promise<unknown> } = { current: Promise.resolve() }
  return <T>(task: () => Promise<T>): Promise<T> => {
    const result = tail.current.then(task, task)
    tail.current = result.catch(() => undefined)
    return result
  }
}
