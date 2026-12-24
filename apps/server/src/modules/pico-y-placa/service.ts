import { PICO_Y_PLACA_RULES } from '@rodada/core'
import { Context, Effect, Layer } from 'effect'

export class PicoYPlaca extends Context.Service<PicoYPlaca>()(
  '@rodada/server/modules/pico-y-placa/PicoYPlaca',
  {
    make: Effect.succeed({
      rules: Effect.fn('PicoYPlaca.rules')(() =>
        Effect.succeed(PICO_Y_PLACA_RULES)
      ),
    }),
  }
) {
  static readonly layer = Layer.effect(PicoYPlaca, PicoYPlaca.make)
}
