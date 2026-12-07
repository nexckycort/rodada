import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Effect, Layer, Schema } from 'effect'
import { HttpRouter, HttpServer } from 'effect/http'
import { AppRoutes } from '../src/app.ts'
import { TEST_ORIGIN, testConfig } from './config.ts'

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
}) {
  const uploadsDir = yield* Effect.acquireRelease(
    Effect.promise(() => mkdtemp(join(tmpdir(), 'rodada-uploads-'))),
    (dir) => Effect.promise(() => rm(dir, { recursive: true, force: true }))
  )
  const { handler, dispose } = HttpRouter.toWebHandler(
    AppRoutes.pipe(
      Layer.provide(HttpServer.layerServices),
      Layer.provide(
        testConfig({
          DATABASE_URL: options.databaseUrl,
          UPLOADS_DIR: uploadsDir,
        })
      )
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

export type TestApp = Effect.Success<ReturnType<typeof makeTestApp>>
