import { Context, Data, Effect, Layer, Option, Schedule } from 'effect'
import {
  FetchHttpClient,
  HttpClient,
  HttpClientRequest,
  HttpClientResponse,
} from 'effect/http'
import { env } from '../../config/env.ts'

export type Mail = {
  readonly to: string
  readonly subject: string
  readonly text: string
}

export class MailNotSent extends Data.TaggedError('MailNotSent')<{
  readonly cause: unknown
}> {}

export class Mailer extends Context.Service<
  Mailer,
  {
    send(mail: Mail): Effect.Effect<void, MailNotSent>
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

      const send = Effect.fn('Mailer.send')(function* (mail: Mail) {
        if (Option.isNone(apiKey)) {
          yield* Effect.logWarning('No RESEND_API_KEY, the mail was not sent')
          return yield* new MailNotSent({ cause: 'no-api-key' })
        }
        return yield* HttpClientRequest.post(
          'https://api.resend.com/emails'
        ).pipe(
          HttpClientRequest.bearerToken(apiKey.value),
          HttpClientRequest.bodyJsonUnsafe({
            from,
            to: [mail.to],
            subject: mail.subject,
            text: mail.text,
          }),
          http.execute,
          Effect.flatMap(HttpClientResponse.filterStatusOk),
          Effect.timeout('10 seconds'),
          Effect.retry({
            times: 2,
            schedule: Schedule.exponential('300 millis'),
          }),
          Effect.tapError((error) =>
            Effect.logError('The mail could not be sent', error)
          ),
          Effect.asVoid,
          Effect.mapError((cause) => new MailNotSent({ cause }))
        )
      })

      return Mailer.of({
        send,
        sendCode: Effect.fn('Mailer.sendCode')(function* (email, code) {
          if (Option.isNone(apiKey) && isDev)
            yield* Effect.logWarning('Code for development', { code })
          yield* send({
            to: email,
            subject: `${code} es tu código de Rodada`,
            text: `Tu código para cambiar la contraseña de Rodada es ${code}. Vence en 10 minutos.\n\nSi no lo pediste, ignora este correo.`,
          }).pipe(Effect.catchTag('MailNotSent', () => Effect.void))
        }),
      })
    })
  ).pipe(Layer.provide(FetchHttpClient.layer))
}
