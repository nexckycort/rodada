import { expect, test } from 'bun:test'
import { createSerialQueue } from './serial-queue'

test('runs writes one at a time, in order', async () => {
  const run = createSerialQueue()
  const log: string[] = []
  const first = Promise.withResolvers<void>()
  const a = run(async () => {
    log.push('a:start')
    await first.promise
    log.push('a:end')
  })
  const b = run(async () => {
    log.push('b')
  })
  await Promise.resolve()
  expect(log).toEqual(['a:start'])
  first.resolve()
  await Promise.all([a, b])
  expect(log).toEqual(['a:start', 'a:end', 'b'])
})

test('a failed write does not block the next one', async () => {
  const run = createSerialQueue()
  const failed = run(() => Promise.reject(new Error('busy')))
  await expect(failed).rejects.toThrow('busy')
  expect(await run(() => Promise.resolve(42))).toBe(42)
})
