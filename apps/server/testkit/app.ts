import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Effect, Layer, Option, Redacted, Schema } from 'effect'
import { HttpRouter, HttpServer, HttpServerRequest } from 'effect/http'
import { AppRoutesWithoutClients } from '../src/app.ts'
import { databaseLiveFor } from '../src/infrastructure/db/client.ts'
import { Mailer } from '../src/modules/auth/mailer.ts'
import { CaptchaSolver } from '../src/modules/documents/captcha-solver.ts'
import { RuntHttp } from '../src/modules/documents/runt.ts'
import { SimitHttp } from '../src/modules/fines/simit.ts'
import type { RoutingHttp } from '../src/modules/routing/routing-http.ts'
import { captchaSolves } from './captcha.ts'
import { TEST_ORIGIN, testConfig } from './config.ts'
import { mailbox } from './mailbox.ts'
import { routingDown } from './routing.ts'
import { runtDown } from './runt.ts'
import { simitDown } from './simit.ts'

const hashPassword = Bun.password.hash.bind(Bun.password)
Bun.password.hash = (password) =>
  hashPassword(password, {
    algorithm: 'argon2id',
    memoryCost: 8,
    timeCost: 1,
  })

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown))
const decodeBody = Schema.decodeEffect(
  Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown))
)

export type TestResponse = {
  readonly status: number
  readonly headers: Headers
  readonly body: Record<string, unknown>
}

export const makeTestApp = Effect.fn(function* (options: {
  readonly databaseUrl: string
  readonly runtHttp?: Layer.Layer<RuntHttp>
  readonly captchaSolver?: Layer.Layer<CaptchaSolver>
  readonly simitHttp?: Layer.Layer<SimitHttp>
  readonly mailer?: Layer.Layer<Mailer>
  readonly routingHttp?: Layer.Layer<RoutingHttp>
  readonly config?: Readonly<Record<string, string>>
  readonly peerAddress?: string
}) {
  const uploadsDir = yield* Effect.acquireRelease(
    Effect.promise(() => mkdtemp(join(tmpdir(), 'rodada-uploads-'))),
    (dir) => Effect.promise(() => rm(dir, { recursive: true, force: true }))
  )
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppRoutesWithoutClients.pipe(
      Layer.provideMerge(connectedFrom(options.peerAddress)),
      Layer.provide(HttpServer.layerServices),
      Layer.provide(
        testConfig({
          DATABASE_URL: options.databaseUrl,
          UPLOADS_DIR: uploadsDir,
          ...options.config,
        })
      ),
      Layer.provide([
        options.runtHttp ?? runtDown(),
        options.captchaSolver ?? captchaSolves(['x7Kp2']).layer,
        options.simitHttp ?? simitDown(),
        options.routingHttp ?? routingDown(),
        options.mailer ?? mailbox().layer,
        databaseLiveFor(Redacted.make(options.databaseUrl)),
      ])
    ),
    { disableLogger: true }
  )
  yield* Effect.addFinalizer(() => Effect.promise(dispose))

  const fetch = (path: string, init?: RequestInit) =>
    Effect.promise(() =>
      handler(new Request(new URL(path, TEST_ORIGIN).href, init))
    )

  const call = (
    method: string,
    path: string,
    request: { readonly json?: object; readonly token?: string } = {}
  ) =>
    Effect.gen(function* () {
      const response = yield* fetch(path, {
        method,
        headers: {
          ...(request.json && { 'content-type': 'application/json' }),
          ...(request.token && { authorization: `Bearer ${request.token}` }),
        },
        ...(request.json && { body: yield* encodeJson(request.json) }),
      })
      const text = yield* Effect.promise(() => response.text())
      return {
        status: response.status,
        headers: response.headers,
        body: text ? yield* decodeBody(text) : {},
      } satisfies TestResponse
    })

  return {
    fetch,
    get: (path: string, token?: string) =>
      call('GET', path, { ...(token && { token }) }),
    post: (path: string, json: object = {}, token?: string) =>
      call('POST', path, { json, ...(token && { token }) }),
    put: (path: string, json: object, token?: string) =>
      call('PUT', path, { json, ...(token && { token }) }),
    delete: (path: string, token?: string) =>
      call('DELETE', path, { ...(token && { token }) }),
  }
})

const connectedFrom = (peerAddress: string | undefined) =>
  peerAddress === undefined
    ? Layer.empty
    : HttpRouter.middleware(
        (effect) =>
          Effect.updateService(
            effect,
            HttpServerRequest.HttpServerRequest,
            (request) =>
              request.modify({ remoteAddress: Option.some(peerAddress) })
          ),
        { global: true }
      )

export type TestApp = Effect.Success<ReturnType<typeof makeTestApp>>
