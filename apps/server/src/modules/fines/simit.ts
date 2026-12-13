import { Context, Data, DateTime, Effect, Layer, Schema } from 'effect'
import {
  FetchHttpClient,
  HttpClient,
  HttpClientRequest,
  HttpClientResponse,
} from 'effect/http'
import { forwardClientIp } from '../../infrastructure/http/client-ip.ts'

const CAPTCHA_URL = 'https://qxcaptcha.fcm.org.co/api.php'
const STATEMENT_URL =
  'https://consultasimit.fcm.org.co/simit/microservices/estado-cuenta-simit/estadocuenta/consulta'
const CAPTCHA_DIFFICULTY = '1'
const NONCES_PER_SLICE = 20_000

const optional = <S extends Schema.Top>(schema: S) =>
  Schema.optional(Schema.NullOr(schema))

const SimitFine = Schema.Struct({
  comparendo: optional(Schema.Boolean),
  numeroComparendo: optional(Schema.String),
  numeroResolucion: optional(Schema.String),
  estadoComparendo: optional(Schema.String),
  estadoCartera: optional(Schema.String),
  nroCoactivo: optional(Schema.String),
  valorPagar: optional(Schema.Number),
  fechaComparendo: optional(Schema.String),
  organismoTransito: optional(Schema.String),
  infracciones: optional(
    Schema.Array(
      Schema.Struct({
        codigoInfraccion: optional(
          Schema.Union([Schema.String, Schema.Number])
        ),
        descripcionInfraccion: optional(Schema.String),
      })
    )
  ),
})
export type SimitFine = typeof SimitFine.Type

const SimitStatement = Schema.Struct({
  multas: Schema.Array(SimitFine),
  totalMultas: optional(Schema.Number),
})

const CaptchaQuestion = Schema.Struct({
  data: Schema.Struct({ question: Schema.String }),
})

export type Statement = {
  readonly fines: readonly SimitFine[]
  readonly total: number
  readonly checkedAt: DateTime.Utc
}

export class SimitDown extends Data.TaggedError('SimitDown')<{
  readonly operation: string
  readonly cause: unknown
}> {}

export class SimitHttp extends Context.Service<SimitHttp>()(
  '@rodada/server/modules/fines/simit/SimitHttp',
  {
    make: Effect.map(HttpClient.HttpClient, (http) =>
      http.pipe(
        HttpClient.mapRequest(HttpClientRequest.acceptJson),
        HttpClient.filterStatusOk
      )
    ),
  }
) {
  static readonly layer = Layer.effect(SimitHttp, SimitHttp.make).pipe(
    Layer.provide(FetchHttpClient.layer)
  )
}

export class Simit extends Context.Service<
  Simit,
  {
    readonly statement: (plate: string) => Effect.Effect<Statement, SimitDown>
  }
>()('@rodada/server/modules/fines/simit', {
  make: Effect.gen(function* () {
    const http = forwardClientIp(yield* SimitHttp)

    const question = HttpClientRequest.post(CAPTCHA_URL).pipe(
      HttpClientRequest.bodyUrlParams({ endpoint: 'question' }),
      http.execute,
      Effect.flatMap(HttpClientResponse.schemaBodyJson(CaptchaQuestion)),
      Effect.mapBoth({
        onSuccess: (body) => body.data.question,
        onFailure: (cause) => new SimitDown({ operation: 'captcha', cause }),
      })
    )

    const fetchStatement = Effect.fn('Simit.fetchStatement')(function* (
      plate: string
    ) {
      const proof = yield* solveCaptcha(
        yield* question,
        Math.floor((yield* DateTime.now).epochMilliseconds / 1000)
      )
      const statement = yield* HttpClientRequest.post(STATEMENT_URL).pipe(
        HttpClientRequest.bodyJsonUnsafe({
          filtro: plate,
          reCaptchaDTO: {
            response: `[${proof}]`,
            consumidor: CAPTCHA_DIFFICULTY,
          },
        }),
        http.execute,
        Effect.flatMap(HttpClientResponse.schemaBodyJson(SimitStatement)),
        Effect.mapError(
          (cause) => new SimitDown({ operation: 'statement', cause })
        )
      )
      return {
        fines: statement.multas,
        total:
          statement.totalMultas ??
          statement.multas.reduce(
            (sum, fine) => sum + (fine.valorPagar ?? 0),
            0
          ),
        checkedAt: yield* DateTime.now,
      }
    })

    return {
      statement: (plate) =>
        fetchStatement(plate.toUpperCase()).pipe(
          Effect.timeoutOrElse({
            duration: '25 seconds',
            orElse: () =>
              Effect.fail(
                new SimitDown({ operation: 'statement', cause: 'timeout' })
              ),
          })
        ),
    }
  }),
}) {
  static readonly layer = Layer.effect(Simit, Simit.make)
}

const solveCaptcha = Effect.fnUntraced(function* (
  question: string,
  time: number
) {
  for (let from = 2; ; from += NONCES_PER_SLICE) {
    const proof = searchProof(question, time, from, from + NONCES_PER_SLICE)
    if (proof !== null) return proof
    yield* Effect.yieldNow
  }
})

const searchProof = (
  question: string,
  time: number,
  from: number,
  to: number
) => {
  for (let nonce = from; nonce < to; nonce++) {
    if (!isPrime(nonce)) continue
    const proof = JSON.stringify({ question, time, nonce })
    if (Bun.CryptoHasher.hash('sha256', proof, 'hex').startsWith('0000')) {
      return proof
    }
  }
  return null
}

const isPrime = (value: number) => {
  for (let divisor = 2; divisor * divisor <= value; divisor++) {
    if (value % divisor === 0) return false
  }
  return value > 1
}
