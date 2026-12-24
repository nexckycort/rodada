import { Api } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { PicoYPlaca } from './service.ts'

export const PicoYPlacaHandlers = HttpApiBuilder.group(
  Api,
  'picoYPlaca',
  (handlers) =>
    Effect.gen(function* () {
      const picoYPlaca = yield* PicoYPlaca
      return handlers.handle('rules', () => picoYPlaca.rules())
    })
)
