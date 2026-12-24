import { encodeSamples } from '@rodada/core'
import { Effect, Schema } from 'effect'
import type { TestApp } from './app.ts'

const decodeUser = Schema.decodeUnknownEffect(
  Schema.Struct({ user: Schema.Struct({ id: Schema.String }) })
)

export const PASSWORD = 'clave-segura-123'

export const signUp = Effect.fn(function* (
  app: TestApp,
  email = `rider-${crypto.randomUUID()}@rodada.test`
) {
  const response = yield* app.post('/api/auth/sign-up/email', {
    email,
    password: PASSWORD,
    name: 'Rider',
  })
  const token = response.headers.get('set-auth-token')
  if (token === null) {
    return yield* Effect.fail(new Error(`sign-up answered ${response.status}`))
  }
  return { token, user: (yield* decodeUser(response.body)).user }
})

const HOUR = 3_600_000

const sample = (t: number, lat: number, lon: number) => ({
  t,
  lat,
  lon,
  alt: 2600,
  accuracy: 5,
  speed: 12,
  heading: 45,
})

export const rideInput = (
  changes: {
    startedAt?: number
    editedAt?: number
    bikeId?: string | null
    stops?: object[]
  } = {}
) => {
  const startedAt = changes.startedAt ?? Date.UTC(2026, 10, 20, 13)
  return {
    title: 'Rodada a La Calera',
    bikeId: changes.bikeId ?? null,
    startedAt,
    endedAt: startedAt + HOUR,
    editedAt: changes.editedAt ?? startedAt + HOUR,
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
      stopCount: changes.stops?.length ?? 0,
    },
    track: encodeSamples([
      sample(startedAt, 4.6097, -74.0817),
      sample(startedAt + 60_000, 4.65, -74.05),
      sample(startedAt + HOUR, 4.75, -73.98),
    ]),
    pauses: [{ from: startedAt + 600_000, to: startedAt + 900_000 }],
    crop: null,
    stops: changes.stops ?? [],
  }
}

export const stopInput = (
  id: string,
  startedAt = Date.UTC(2026, 10, 20, 13, 30)
) => ({
  id,
  startedAt,
  endedAt: startedAt + 300_000,
  durationS: 300,
  lat: 4.75,
  lon: -73.98,
  kind: 'fuel',
  placeName: 'Estación La Calera',
  note: null,
  expense: { amount: 20_000, currency: 'COP' },
  fuel: { liters: 4.5, total: { amount: 20_000, currency: 'COP' } },
})
