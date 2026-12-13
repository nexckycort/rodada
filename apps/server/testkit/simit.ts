import { Effect, Layer, Predicate, Schema } from 'effect'
import {
  HttpClient,
  HttpClientError,
  type HttpClientRequest,
  HttpClientResponse,
} from 'effect/http'
import { SimitHttp } from '../src/modules/fines/simit.ts'

const StatementQuery = Schema.Struct({
  filtro: Schema.String,
  reCaptchaDTO: Schema.Struct({ response: Schema.String }),
})

const decodeQuery = Schema.decodeUnknownSync(
  Schema.fromJsonString(StatementQuery)
)

export const simitFine = (
  number: string,
  overrides: Readonly<Record<string, unknown>> = {}
) => ({
  comparendo: true,
  numeroComparendo: number,
  numeroResolucion: null,
  estadoComparendo: 'Pendiente',
  estadoCartera: null,
  nroCoactivo: null,
  valorPagar: 604_000,
  fechaComparendo: '12/09/2026 11:52:00',
  organismoTransito: 'Bogota D.C.',
  infracciones: [
    {
      codigoInfraccion: 'C02',
      descripcionInfraccion: 'Estacionar un vehículo en sitios prohibidos.',
    },
  ],
  infractor: { nombre: 'ANA***', numeroDocumento: '' },
  ...overrides,
})

export const simitResponds = (
  fines: (plate: string) => ReturnType<typeof simitFine>[]
) => {
  const queries: { plate: string; proof: string }[] = []
  const forwardedFor: (string | null)[] = []
  const layer = Layer.succeed(
    SimitHttp,
    HttpClient.make((request) =>
      Effect.succeed(HttpClientResponse.fromWeb(request, respond(request)))
    )
  )
  const respond = (request: HttpClientRequest.HttpClientRequest) => {
    forwardedFor.push(request.headers['x-forwarded-for'] ?? null)
    if (request.url.endsWith('/api.php')) {
      return Response.json({ error: false, data: { question: 'q-test' } })
    }
    const query = decodeQuery(
      Predicate.isTagged(request.body, 'Uint8Array')
        ? new TextDecoder().decode(request.body.body)
        : ''
    )
    queries.push({ plate: query.filtro, proof: query.reCaptchaDTO.response })
    const multas = fines(query.filtro)
    return Response.json({
      multas,
      totalMultas: multas.reduce((sum, fine) => sum + fine.valorPagar, 0),
      pazSalvo: multas.length === 0,
    })
  }
  return { queries, forwardedFor, layer }
}

export const simitDown = () =>
  Layer.succeed(
    SimitHttp,
    HttpClient.make((request) =>
      Effect.fail(
        new HttpClientError.HttpClientError({
          reason: new HttpClientError.TransportError({
            request,
            description: 'connection refused',
          }),
        })
      )
    )
  )
