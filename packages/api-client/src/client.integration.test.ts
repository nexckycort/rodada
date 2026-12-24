import { afterAll, beforeEach, describe, expect, test } from 'bun:test'
import { RideNotFound, StopNotFound } from '@rodada/contracts'
import { ApiDefect, makeApiClient } from './client.ts'
import { uploadStopPhoto } from './photos.ts'

const RIDE_ID = '0193a1f0-0000-7000-8000-000000000001'
const STOP_ID = '0193a1f0-0000-7000-8000-000000000002'
const PHOTO_ID = '0193a1f0-0000-7000-8000-000000000003'

const bikes = {
  data: [
    {
      id: '0193a1f0-0000-7000-8000-000000000004',
      name: 'La negra',
      brand: 'Yamaha',
      model: 'FZ 2.0',
      cc: 150,
      odometerKm: 12_000,
      kmPerLiter: 38,
      fuelPricePerLiter: { amount: 4200, currency: 'COP' },
      fuelUnit: 'gallon' as const,
      plate: null,
      year: null,
      tankLiters: null,
      updatedAt: 1_700_000_000_000,
    },
  ],
}

const stop = (kind: string) => ({
  id: STOP_ID,
  startedAt: 1_700_000_100_000,
  endedAt: 1_700_000_400_000,
  durationS: 300,
  lat: 4.6,
  lon: -74.08,
  kind,
  placeName: null,
  note: null,
  expense: null,
  fuel: null,
  photos: [],
})

const ride = (stopKind: string) => ({
  id: RIDE_ID,
  title: 'Rodada a La Calera',
  bikeId: null,
  startedAt: 1_700_000_000_000,
  endedAt: 1_700_003_600_000,
  updatedAt: 1_700_003_600_000,
  editedAt: 1_700_003_600_000,
  stats: {
    distanceM: 42_000,
    elapsedS: 3600,
    movingS: 3000,
    stoppedS: 600,
    avgMovingKmh: 50.4,
    avgTotalKmh: 42,
    maxKmh: 96,
    elevationGainM: 500,
    elevationLossM: 480,
    minAltM: 2600,
    maxAltM: 3100,
    stopCount: 1,
  },
  track: 'encoded',
  pauses: [],
  crop: null,
  stops: [stop(stopKind)],
})

let respond: (request: Request) => Response | Promise<Response>
const seen: {
  method: string
  path: string
  headers: Headers
  body: Uint8Array
}[] = []
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  fetch: async (request) => {
    seen.push({
      method: request.method,
      path: new URL(request.url).pathname,
      headers: new Headers(request.headers),
      body: new Uint8Array(await request.clone().arrayBuffer()),
    })
    return respond(request)
  },
})
afterAll(() => server.stop(true))
beforeEach(() => {
  seen.length = 0
  respond = () => Response.json(bikes)
})

const api = makeApiClient({ baseUrl: server.url.origin })

describe('makeApiClient', () => {
  test('decodes a successful response', async () => {
    expect(await api.bikes.list.request()).toEqual(bikes)
  })

  test('rejects with the error the endpoint declares', async () => {
    respond = () => Response.json({ _tag: 'RideNotFound' }, { status: 404 })

    const error = await api.rides.get
      .request({ params: { id: RIDE_ID } })
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(RideNotFound)
  })

  test('keeps a ride readable when a stop kind is newer than this build', async () => {
    respond = () => Response.json(ride('carwash'))

    const found = await api.rides.get.request({ params: { id: RIDE_ID } })

    expect(found.stops.map((s) => s.kind)).toEqual(['unknown'])
  })

  test('asks for headers on every request', async () => {
    let calls = 0
    const client = makeApiClient({
      baseUrl: server.url.origin,
      headers: async () => ({ authorization: `Bearer t${++calls}` }),
    })

    await client.bikes.list.request()
    await client.bikes.list.request()

    expect(seen.map((r) => r.headers.get('authorization'))).toEqual([
      'Bearer t1',
      'Bearer t2',
    ])
  })

  test('rejects with ApiDefect when the query is cancelled', async () => {
    respond = () => new Promise(() => {})
    const controller = new AbortController()
    const { queryFn } = api.bikes.list.queryOptions()

    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- TanStack types queryFn loosely
    const pending = (queryFn as (context: { signal: AbortSignal }) => unknown)({
      signal: controller.signal,
    })
    controller.abort()

    await expect(pending).rejects.toBeInstanceOf(ApiDefect)
  })
})

describe('query keys', () => {
  test('nests endpoint keys under their group for invalidation', () => {
    expect(api.rides.key()).toEqual(['api', 'rides'])
    expect(api.rides.list.key()).toEqual(['api', 'rides', 'list'])
    expect(api.rides.upsert.mutationOptions().mutationKey).toEqual(
      api.rides.upsert.key()
    )
  })
})

describe('uploadStopPhoto', () => {
  const target = { rideId: RIDE_ID, stopId: STOP_ID, photoId: PHOTO_ID }
  const options = {
    baseUrl: server.url.origin,
    headers: async () => ({ authorization: 'Bearer token' }),
  }

  test('sends the JPEG bytes and decodes the stored photo', async () => {
    const photo = { id: PHOTO_ID, url: `/api/photos/${PHOTO_ID}` }
    respond = () => Response.json(photo)

    const stored = await uploadStopPhoto(
      options,
      target,
      new Uint8Array([1, 2, 3])
    )

    const request = seen.find((r) => r.method === 'PUT')
    expect(stored).toEqual(photo)
    expect(request?.path).toBe(
      `/api/rides/${RIDE_ID}/stops/${STOP_ID}/photos/${PHOTO_ID}`
    )
    expect(request?.headers.get('content-type')).toBe('image/jpeg')
    expect(request?.headers.get('authorization')).toBe('Bearer token')
    expect(request?.body).toEqual(new Uint8Array([1, 2, 3]))
  })

  test('rejects with the error the endpoint declares', async () => {
    respond = () => Response.json({ _tag: 'StopNotFound' }, { status: 404 })

    const error = await uploadStopPhoto(
      options,
      target,
      new Uint8Array([1])
    ).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(StopNotFound)
  })

  test('rejects with ApiDefect when the photo is too large', async () => {
    respond = () => new Response(null, { status: 413 })

    const error = await uploadStopPhoto(
      options,
      target,
      new Uint8Array([1])
    ).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiDefect)
  })
})
