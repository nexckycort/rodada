import { Context, Data, Effect, Layer, Schema } from 'effect'
import {
  FetchHttpClient,
  HttpClient,
  HttpClientRequest,
  HttpClientResponse,
} from 'effect/http'
import { forwardClientIp } from '../../infrastructure/http/client-ip.ts'
import { CaptchaSolver } from './captcha-solver.ts'

const BASE_URL = 'https://runtproapi.runt.gov.co/CYRConsultaVehiculoMS'
const NATIONAL = 'NACIONAL'
const BY_PLATE_AND_OWNER = '1'
const NATIONAL_INSPECTIONS = 'N'

const optional = <S extends Schema.Top>(schema: S) =>
  Schema.optional(Schema.NullOr(schema))

const Captcha = Schema.Struct({ id: Schema.String, imagen: Schema.String })

const AuthFields = {
  error: optional(Schema.Boolean),
  token: optional(Schema.String),
  descripcionRespuesta: optional(Schema.String),
}

const AuthAnswer = Schema.Struct({
  ...AuthFields,
  response: optional(Schema.Struct(AuthFields)),
})

const SoatPolicies = Schema.Array(
  Schema.Struct({ fechaVencimSoat: optional(Schema.String) })
)

const Inspections = Schema.Struct({
  revisiones: optional(
    Schema.Array(
      Schema.Struct({ fechaVencimientoRvt: optional(Schema.String) })
    )
  ),
})

export type RuntQuery = {
  readonly plate: string
  readonly documentType: string
  readonly document: string
}

export type RuntDates = {
  readonly soatExpiresOn: string | null
  readonly inspectionExpiresOn: string | null
}

export class RuntDown extends Data.TaggedError('RuntDown')<{
  readonly operation: string
  readonly cause: unknown
}> {}

export class RuntRefused extends Data.TaggedError('RuntRefused')<{
  readonly message: string
}> {}

export class RuntHttp extends Context.Service<RuntHttp>()(
  '@rodada/server/modules/documents/runt/RuntHttp',
  {
    make: Effect.map(HttpClient.HttpClient, (http) =>
      http.pipe(HttpClient.mapRequest(HttpClientRequest.acceptJson))
    ),
  }
) {
  static readonly layer = Layer.effect(RuntHttp, RuntHttp.make).pipe(
    Layer.provide(FetchHttpClient.layer)
  )
}

export class Runt extends Context.Service<
  Runt,
  {
    readonly documents: (
      query: RuntQuery
    ) => Effect.Effect<RuntDates, RuntDown | RuntRefused>
  }
>()('@rodada/server/modules/documents/runt', {
  make: Effect.gen(function* () {
    const http = forwardClientIp(yield* RuntHttp)
    const solver = yield* CaptchaSolver
    const ok = HttpClient.filterStatusOk(http)

    const read = <S extends Schema.Top>(
      operation: string,
      request: HttpClientRequest.HttpClientRequest,
      schema: S
    ) =>
      ok.execute(request).pipe(
        Effect.flatMap(HttpClientResponse.schemaBodyJson(schema)),
        Effect.mapError((cause) => new RuntDown({ operation, cause }))
      )

    const authenticate = Effect.fn('Runt.authenticate')(function* (
      query: RuntQuery & {
        readonly captchaId: string
        readonly captcha: string
      }
    ) {
      const response = yield* HttpClientRequest.post(`${BASE_URL}/auth`).pipe(
        HttpClientRequest.bodyJsonUnsafe({
          procedencia: NATIONAL,
          tipoConsulta: BY_PLATE_AND_OWNER,
          placa: query.plate,
          tipoDocumento: query.documentType,
          documento: query.document,
          captcha: query.captcha,
          idLibreCaptcha: query.captchaId,
          valueCaptchaEncripted: '',
          verBannerSoat: true,
        }),
        http.execute,
        Effect.mapError((cause) => new RuntDown({ operation: 'auth', cause }))
      )
      const body = yield* HttpClientResponse.schemaBodyJson(AuthAnswer)(
        response
      ).pipe(
        Effect.mapError((cause) => new RuntDown({ operation: 'auth', cause }))
      )
      const answer = body.response ?? body
      if (response.status === 200 && !answer.error && answer.token) {
        return answer.token
      }
      if (response.status < 500 && answer.descripcionRespuesta) {
        return yield* new RuntRefused({
          message: answer.descripcionRespuesta,
        })
      }
      return yield* new RuntDown({
        operation: 'auth',
        cause: `status ${response.status}`,
      })
    })

    const fetchDates = Effect.fn('Runt.fetchDates')(function* (token: string) {
      const authorized = HttpClientRequest.setHeader(
        'Auth-Token',
        `Bearer ${token}`
      )
      const [policies, inspections] = yield* Effect.all(
        [
          read(
            'soat',
            authorized(HttpClientRequest.get(`${BASE_URL}/soat`)),
            SoatPolicies
          ),
          read(
            'rtms',
            authorized(
              HttpClientRequest.get(`${BASE_URL}/rtms`).pipe(
                HttpClientRequest.setUrlParam('tipo', NATIONAL_INSPECTIONS)
              )
            ),
            Inspections
          ),
        ],
        { concurrency: 'unbounded' }
      )
      return {
        soatExpiresOn: latest(policies.map((policy) => policy.fechaVencimSoat)),
        inspectionExpiresOn: latest(
          (inspections.revisiones ?? []).map(
            (inspection) => inspection.fechaVencimientoRvt
          )
        ),
      }
    })

    const attempt = Effect.fn('Runt.attempt')(function* (args: {
      readonly query: RuntQuery
      readonly captcha: { readonly id: string; readonly captcha: string }
    }) {
      const token = yield* authenticate({
        ...args.query,
        captchaId: args.captcha.id,
        captcha: args.captcha.captcha,
      })
      return yield* fetchDates(token)
    })

    const solvedCaptcha = Effect.fn('Runt.solvedCaptcha')(function* () {
      const captcha = yield* read(
        'captcha',
        HttpClientRequest.get(`${BASE_URL}/captcha/libre-captcha/generar`),
        Captcha
      )
      const answer = yield* solver.solve(captcha.imagen)
      if (answer.length !== CAPTCHA_LENGTH) return null
      return { id: captcha.id, captcha: answer }
    })

    const documents = Effect.fn('Runt.documents')(function* (query: RuntQuery) {
      let captchaRefused: RuntRefused | null = null
      for (let nth = 0; nth < MAX_CAPTCHA_ATTEMPTS; nth++) {
        const captcha = yield* solvedCaptcha().pipe(
          Effect.catchTag('CaptchaSolveError', (error) =>
            Effect.logError(
              'RUNT captcha could not be solved',
              error.cause
            ).pipe(
              Effect.andThen(
                Effect.fail(
                  new RuntDown({ operation: 'captcha', cause: error.cause })
                )
              )
            )
          )
        )
        if (captcha === null) continue
        const outcome = yield* attempt({ query, captcha }).pipe(
          Effect.catchTag('RuntRefused', (error) =>
            Effect.succeed({ refused: error })
          )
        )
        if ('refused' in outcome) {
          if (!/captcha/i.test(outcome.refused.message)) {
            return yield* outcome.refused
          }
          captchaRefused = outcome.refused
          continue
        }
        return outcome
      }
      yield* Effect.logWarning('RUNT captcha failed repeatedly', {
        attempts: MAX_CAPTCHA_ATTEMPTS,
        message: captchaRefused?.message,
      })
      return yield* new RuntDown({
        operation: 'captcha',
        cause: `refused ${MAX_CAPTCHA_ATTEMPTS} times`,
      })
    })

    return {
      documents: (query) =>
        documents(query).pipe(
          Effect.timeoutOrElse({
            duration: '25 seconds',
            orElse: () =>
              Effect.fail(
                new RuntDown({ operation: 'documents', cause: 'timeout' })
              ),
          })
        ),
    }
  }),
}) {
  static readonly layer = Layer.effect(Runt, Runt.make)
}

const MAX_CAPTCHA_ATTEMPTS = 5
const CAPTCHA_LENGTH = 5

const latest = (dates: readonly (string | null | undefined)[]) =>
  dates
    .flatMap((date) => isoDay(date) ?? [])
    .reduce<string | null>(
      (newest, day) => (newest === null || day > newest ? day : newest),
      null
    )

const isoDay = (date: string | null | undefined) =>
  date?.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? null
