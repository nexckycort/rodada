import { Context, Effect, Layer, Option, Schedule } from 'effect'
import {
  FetchHttpClient,
  HttpClient,
  HttpClientRequest,
  HttpClientResponse,
} from 'effect/http'
import { env } from '../../config/env.ts'

export class Mailer extends Context.Service<
  Mailer,
  {
    sendCode(email: string, code: string): Effect.Effect<void>
  }
>()('@rodada/server/modules/auth/Mailer') {
  static readonly layer = Layer.effect(
    Mailer,
    Effect.gen(function* () {
      const http = yield* HttpClient.HttpClient
      const apiKey = yield* env.resendApiKey
      const from = yield* env.mailFrom
      const isDev = yield* env.isDev

      return Mailer.of({
        sendCode: Effect.fn('Mailer.sendCode')(function* (email, code) {
          if (Option.isNone(apiKey)) {
            yield* Effect.logWarning(
              'No RESEND_API_KEY, the code was not sent',
              isDev ? { code } : {}
            )
            return
          }
          yield* HttpClientRequest.post('https://api.resend.com/emails').pipe(
            HttpClientRequest.bearerToken(apiKey.value),
            HttpClientRequest.bodyJsonUnsafe({
              from,
              to: [email],
              subject: `${code} es tu código de Rodada`,
              text: `Tu código para cambiar la contraseña de Rodada es ${code}. Vence en 10 minutos.\n\nSi no lo pediste, ignora este correo.`,
            }),
            http.execute,
            Effect.flatMap(HttpClientResponse.filterStatusOk),
            Effect.timeout('10 seconds'),
            Effect.retry({
              times: 2,
              schedule: Schedule.exponential('300 millis'),
            }),
            Effect.asVoid,
            Effect.catch((error) =>
              Effect.logError('The code could not be sent', error)
            )
          )
        }),
      })
    })
  ).pipe(Layer.provide(FetchHttpClient.layer))
}
