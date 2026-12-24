import { describe, expect, test } from 'bun:test'
import { OpenApi } from 'effect/http-api'
import { Api } from './api.ts'

const METHODS = ['get', 'post', 'put', 'delete', 'patch'] as const

const operations = () =>
  Object.entries(OpenApi.fromApi(Api).paths).flatMap(([path, item]) =>
    METHODS.flatMap((method) => {
      const operation = item[method]
      return operation ? [{ path, method, operation }] : []
    })
  )

describe('Api contract', () => {
  test('exposes the routes and statuses clients rely on', () => {
    const surface = operations().map(
      ({ path, method, operation }) =>
        `${method.toUpperCase()} ${path} → ${Object.keys(operation.responses).join(' ')}`
    )

    expect(surface).toEqual([
      'GET /api/me → 200 400 401 500',
      'GET /api/bikes → 200 400 401 500',
      'PUT /api/bikes/{id} → 200 400 401 404 500',
      'DELETE /api/bikes/{id} → 204 400 401 404 500',
      'GET /api/rides → 200 400 401 500',
      'GET /api/rides/totals → 200 400 401 500',
      'GET /api/rides/{id} → 200 400 401 404 500',
      'PUT /api/rides/{id} → 200 400 401 404 500',
      'DELETE /api/rides/{id} → 204 400 401 404 500',
      'PUT /api/rides/{rideId}/stops/{stopId}/photos/{photoId} → 200 400 401 404 500',
      'GET /api/photos/{photoId} → 200 400 401 404 500',
      'DELETE /api/photos/{photoId} → 204 400 401 404 500',
      'GET /api/bikes/{id}/documents → 200 400 401 404 500 503',
      'POST /api/bikes/{id}/documents/refresh → 200 400 401 404 422 500 503',
      'GET /api/bikes/{id}/fines/summary → 200 400 401 404 500 503',
      'GET /api/bikes/{id}/fines → 200 400 401 404 500 503',
      'POST /api/bikes/{id}/fines/refresh → 200 400 401 404 422 500 503',
      'GET /api/bikes/{bikeId}/garage → 200 400 401 404 500',
      'PUT /api/garage/{id} → 200 400 401 404 500',
      'DELETE /api/garage/{id} → 204 400 401 404 500',
      'GET /api/sync/changes → 200 400 401 500',
      'PUT /api/live/{id} → 200 400 401 404 500',
      'DELETE /api/live/{id} → 204 400 401 404 500',
      'PUT /api/live/{id}/position → 204 400 401 404 500',
      'PUT /api/groups/{id} → 200 400 401 403 404 500',
      'DELETE /api/groups/{id} → 204 400 401 403 404 500',
      'POST /api/groups/join → 200 400 401 404 409 429 500',
      'POST /api/groups/{id}/sync → 200 400 401 404 500',
      'DELETE /api/groups/{id}/members/{memberId} → 204 400 401 403 404 500',
      'GET /api/pico-y-placa → 200 400 500',
      'PUT /api/emergency/{id} → 200 400 401 404 422 429 500 503',
      'PUT /api/emergency/{id}/all-clear → 200 400 401 404 500 503',
      'POST /api/routes/plan → 200 400 401 422 429 500 503',
      'GET /api/places → 200 400 401 429 500 503',
    ])
  })
})

describe('Lists', () => {
  test('are paginated with a cursor, never a bare array', () => {
    const spec = OpenApi.fromApi(Api)
    const isArray = (schema: object) => {
      const ref = '$ref' in schema ? String(schema.$ref) : undefined
      const resolved = ref
        ? spec.components.schemas[ref.split('/').at(-1) ?? '']
        : schema
      return (
        resolved !== undefined &&
        'type' in resolved &&
        resolved.type === 'array'
      )
    }

    const bareArrays = operations()
      .filter(({ operation }) =>
        Object.values(operation.responses)
          .flatMap((response) => Object.values(response.content ?? {}))
          .some(({ schema }) => schema !== undefined && isArray(schema))
      )
      .map(({ path, method }) => `${method.toUpperCase()} ${path}`)

    expect(bareArrays).toEqual([])
  })
})
