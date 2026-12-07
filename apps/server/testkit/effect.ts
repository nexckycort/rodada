import { test } from 'bun:test'
import { Cause, Effect, Exit, type Scope } from 'effect'

const run =
  <A, E>(body: () => Effect.Effect<A, E, Scope.Scope>) =>
  async () => {
    const exit = await Effect.runPromiseExit(Effect.scoped(body()))
    if (Exit.isFailure(exit)) throw Cause.squash(exit.cause)
  }

export const testEffect = <A, E>(
  name: string,
  body: () => Effect.Effect<A, E, Scope.Scope>,
  timeout?: number
) => test(name, run(body), timeout)

testEffect.skip = <A, E>(
  name: string,
  body: () => Effect.Effect<A, E, Scope.Scope>,
  timeout?: number
) => test.skip(name, run(body), timeout)
