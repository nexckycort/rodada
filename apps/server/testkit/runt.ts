import { Effect, Layer, Predicate, Schema } from 'effect'
import {
  HttpClient,
  HttpClientError,
  type HttpClientRequest,
  HttpClientResponse,
} from 'effect/http'
import { RuntHttp } from '../src/modules/documents/runt.ts'

const TOKEN = 'runt-session'

const AuthBody = Schema.Struct({
  placa: Schema.String,
  tipoDocumento: Schema.String,
  documento: Schema.String,
  captcha: Schema.String,
  idLibreCaptcha: Schema.String,
})

const decodeAuth = Schema.decodeUnknownSync(Schema.fromJsonString(AuthBody))

type Answer = {
  readonly soat?: readonly string[]
  readonly inspections?: readonly string[]
  readonly refuse?: string
  readonly accept?: string
  readonly limit?: string
}

export const runtResponds = (answer: Answer = {}) => {
  const auths: (typeof AuthBody.Type)[] = []
  const captchas: string[] = []
  const forwardedFor: (string | null)[] = []
  const layer = Layer.succeed(
    RuntHttp,
    HttpClient.make((request) =>
      Effect.succeed(HttpClientResponse.fromWeb(request, respond(request)))
    )
  )
  const respond = (request: HttpClientRequest.HttpClientRequest) => {
    forwardedFor.push(request.headers['x-forwarded-for'] ?? null)
    if (request.url.endsWith('/captcha/libre-captcha/generar')) {
      const id = `captcha-${captchas.length + 1}`
      captchas.push(id)
      return Response.json({
        error: false,
        id,
        imagen: 'data:image/png;base64,iVBORw0KGgo=',
      })
    }
    if (request.url.endsWith('/auth')) {
      const decoded = decodeAuth(
        Predicate.isTagged(request.body, 'Uint8Array')
          ? new TextDecoder().decode(request.body.body)
          : ''
      )
      auths.push(decoded)
      if (answer.limit) {
        return Response.json({
          response: { error: true, descripcionRespuesta: answer.limit },
        })
      }
      if (
        !answer.refuse &&
        answer.accept &&
        answer.accept !== decoded.captcha
      ) {
        return Response.json(
          {
            codigoResultado: 'ERROR',
            descripcionRespuesta: 'El captcha no es valido.',
          },
          { status: 400 }
        )
      }
      return answer.refuse
        ? Response.json(
            { codigoResultado: 'ERROR', descripcionRespuesta: answer.refuse },
            { status: 400 }
          )
        : Response.json({ error: false, token: TOKEN })
    }
    if (request.headers['auth-token'] !== `Bearer ${TOKEN}`) {
      return Response.json({}, { status: 401 })
    }
    if (request.url.includes('/soat')) {
      return Response.json(
        (answer.soat ?? []).map((fechaVencimSoat) => ({
          numSoat: '123',
          fechaVencimSoat,
          estado: 'VIGENTE',
        }))
      )
    }
    return Response.json({
      revisiones: (answer.inspections ?? []).map((fechaVencimientoRvt) => ({
        tipoRevision: 'REVISION TECNICO-MECANICO',
        fechaVencimientoRvt,
      })),
    })
  }
  return { auths, captchas, forwardedFor, layer }
}

export const runtDown = () =>
  Layer.succeed(
    RuntHttp,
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
