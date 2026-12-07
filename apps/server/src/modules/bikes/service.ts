import { type BikeInput, BikeNotFound } from '@rodada/contracts'
import { Context, Effect, Layer, Option } from 'effect'
import { BikesRepo } from './repo.ts'

export class Bikes extends Context.Service<Bikes>()(
  '@rodada/server/modules/bikes/Bikes',
  {
    make: Effect.gen(function* () {
      const repo = yield* BikesRepo
      return {
        list: Effect.fn('Bikes.list')(function* (userId: string) {
          return { data: yield* repo.list(userId) }
        }),

        upsert: Effect.fn('Bikes.upsert')(function* (
          userId: string,
          id: string,
          input: BikeInput
        ) {
          const bike = yield* repo.upsert(userId, id, input)
          if (Option.isNone(bike)) return yield* new BikeNotFound()
          return bike.value
        }),

        remove: Effect.fn('Bikes.remove')(function* (
          userId: string,
          id: string
        ) {
          const removed = yield* repo.remove(userId, id)
          return yield* removed ? Effect.void : Effect.fail(new BikeNotFound())
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Bikes, Bikes.make)
}
