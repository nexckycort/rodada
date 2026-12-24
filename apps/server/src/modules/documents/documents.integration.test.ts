import { describe, expect } from 'bun:test'
import { Effect } from 'effect'
import { makeTestApp } from '../../../testkit/app.ts'
import { captchaSolves } from '../../../testkit/captcha.ts'
import { testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { signUp } from '../../../testkit/fixtures.ts'
import { runtDown, runtResponds } from '../../../testkit/runt.ts'

const databaseUrl = testDatabase()

const RENEWED = {
  soat: ['2026-03-14T00:00:00.000-05:00', '2027-03-14T00:00:00.000-05:00'],
  inspections: ['2027-06-02T00:00:00.000-05:00'],
}

const OWNER = { documentType: 'cc', document: '1020304050' } as const

const createBike = (app: Parameters<typeof signUp>[0], token: string) => {
  const id = crypto.randomUUID()
  return app
    .put(
      `/api/bikes/${id}`,
      {
        name: 'La negra',
        brand: 'Yamaha',
        model: 'FZ',
        cc: 150,
        odometerKm: 12_000,
        kmPerLiter: 38,
        fuelPricePerLiter: null,
        fuelUnit: 'liter',
        plate: null,
        year: null,
        tankLiters: null,
      },
      token
    )
    .pipe(Effect.as(id))
}

describe('bike documents', () => {
  testEffect("a rider never queries the RUNT for another rider's bike", () =>
    Effect.gen(function* () {
      const runt = runtResponds(RENEWED)
      const app = yield* makeTestApp({
        databaseUrl: databaseUrl,
        runtHttp: runt.layer,
      })
      const owner = yield* signUp(app)
      const stranger = yield* signUp(app)
      const bikeId = yield* createBike(app, owner.token)

      const attempts = yield* Effect.forEach(
        [
          app.get(`/api/bikes/${bikeId}/documents`, stranger.token),
          app.post(
            `/api/bikes/${bikeId}/documents/refresh`,
            { plate: 'XYZ78D', owner: OWNER },
            stranger.token
          ),
        ],
        (response) => Effect.map(response, (r) => r.status)
      )

      expect(attempts).toEqual([404, 404])
      expect(runt.auths).toEqual([])
    })
  )

  testEffect('answers the stored dates before the first refresh', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl: databaseUrl })
      const rider = yield* signUp(app)
      const bikeId = yield* createBike(app, rider.token)

      const response = yield* app.get(
        `/api/bikes/${bikeId}/documents`,
        rider.token
      )

      expect(response.status).toBe(200)
      expect(response.body).toEqual({
        plate: null,
        owner: null,
        soatExpiresOn: null,
        inspectionExpiresOn: null,
        checkedAt: null,
      })
    })
  )

  testEffect('consults the RUNT with the plate and the owner document', () =>
    Effect.gen(function* () {
      const runt = runtResponds(RENEWED)
      const app = yield* makeTestApp({
        databaseUrl: databaseUrl,
        runtHttp: runt.layer,
      })
      const rider = yield* signUp(app)
      const bikeId = yield* createBike(app, rider.token)
      const bike = `/api/bikes/${bikeId}`

      const refreshed = yield* app.post(
        `${bike}/documents/refresh`,
        { plate: 'xyz78d', owner: OWNER },
        rider.token
      )

      expect(refreshed.status).toBe(200)
      expect(refreshed.body).toMatchObject({
        plate: 'XYZ78D',
        owner: OWNER,
        soatExpiresOn: '2027-03-14',
        inspectionExpiresOn: '2027-06-02',
      })
      expect(runt.auths).toEqual([
        {
          placa: 'XYZ78D',
          tipoDocumento: 'C',
          documento: '1020304050',
          captcha: 'x7Kp2',
          idLibreCaptcha: expect.any(String),
        },
      ])

      const stored = yield* app.get(`${bike}/documents`, rider.token)
      expect(stored.body).toMatchObject({
        plate: 'XYZ78D',
        owner: OWNER,
        soatExpiresOn: '2027-03-14',
        inspectionExpiresOn: '2027-06-02',
        checkedAt: expect.any(Number),
      })

      const again = yield* app.post(
        `${bike}/documents/refresh`,
        {},
        rider.token
      )
      expect(again.status).toBe(200)
      expect(runt.auths).toHaveLength(2)
      expect(runt.auths[1]).toMatchObject({ placa: 'XYZ78D' })
    })
  )

  testEffect('refuses the first refresh without a plate or an owner', () =>
    Effect.gen(function* () {
      const runt = runtResponds(RENEWED)
      const app = yield* makeTestApp({
        databaseUrl: databaseUrl,
        runtHttp: runt.layer,
      })
      const rider = yield* signUp(app)
      const bikeId = yield* createBike(app, rider.token)
      const bike = `/api/bikes/${bikeId}`

      const withoutPlate = yield* app.post(
        `${bike}/documents/refresh`,
        { owner: OWNER },
        rider.token
      )
      const withoutOwner = yield* app.post(
        `${bike}/documents/refresh`,
        { plate: 'XYZ78D' },
        rider.token
      )

      expect(withoutPlate.status).toBe(422)
      expect(withoutPlate.body).toMatchObject({
        message: 'Ingresa la placa de tu moto.',
      })
      expect(withoutOwner.status).toBe(422)
      expect(withoutOwner.body).toMatchObject({
        message: 'Ingresa el documento del propietario.',
      })
      expect(runt.auths).toEqual([])
    })
  )

  testEffect('surfaces a RUNT rejection message', () =>
    Effect.gen(function* () {
      const runt = runtResponds({
        refuse: 'El documento no corresponde a la placa.',
      })
      const app = yield* makeTestApp({
        databaseUrl: databaseUrl,
        runtHttp: runt.layer,
      })
      const rider = yield* signUp(app)
      const bikeId = yield* createBike(app, rider.token)

      const response = yield* app.post(
        `/api/bikes/${bikeId}/documents/refresh`,
        { plate: 'XYZ78D', owner: OWNER },
        rider.token
      )

      expect(response.status).toBe(422)
      expect(response.body).toMatchObject({
        message: 'El documento no corresponde a la placa.',
      })
      expect(runt.auths).toHaveLength(1)
    })
  )

  testEffect('retries a captcha rejection until the RUNT accepts', () =>
    Effect.gen(function* () {
      const runt = runtResponds({ ...RENEWED, accept: 'x7Kp2' })
      const solver = captchaSolves(['wrng1', 'wrng2', 'x7Kp2'])
      const app = yield* makeTestApp({
        databaseUrl: databaseUrl,
        runtHttp: runt.layer,
        captchaSolver: solver.layer,
      })
      const rider = yield* signUp(app)
      const bikeId = yield* createBike(app, rider.token)

      const response = yield* app.post(
        `/api/bikes/${bikeId}/documents/refresh`,
        { plate: 'XYZ78D', owner: OWNER },
        rider.token
      )

      expect(response.status).toBe(200)
      expect(runt.captchas).toHaveLength(3)
      expect(runt.auths).toHaveLength(3)
    })
  )

  testEffect(
    'skips a captcha read with the wrong length without querying',
    () =>
      Effect.gen(function* () {
        const runt = runtResponds({ ...RENEWED, accept: 'x7Kp2' })
        const solver = captchaSolves(['nNQayY', 'x7K', 'x7Kp2'])
        const app = yield* makeTestApp({
          databaseUrl: databaseUrl,
          runtHttp: runt.layer,
          captchaSolver: solver.layer,
        })
        const rider = yield* signUp(app)
        const bikeId = yield* createBike(app, rider.token)

        const response = yield* app.post(
          `/api/bikes/${bikeId}/documents/refresh`,
          { plate: 'XYZ78D', owner: OWNER },
          rider.token
        )

        expect(response.status).toBe(200)
        expect(runt.captchas).toHaveLength(3)
        expect(runt.auths.map((auth) => auth.captcha)).toEqual(['x7Kp2'])
      })
  )

  testEffect('surfaces the RUNT query limit instead of retrying', () =>
    Effect.gen(function* () {
      const runt = runtResponds({
        limit: 'Se ha excedido el límite de consultas.',
      })
      const app = yield* makeTestApp({
        databaseUrl: databaseUrl,
        runtHttp: runt.layer,
      })
      const rider = yield* signUp(app)
      const bikeId = yield* createBike(app, rider.token)

      const response = yield* app.post(
        `/api/bikes/${bikeId}/documents/refresh`,
        { plate: 'XYZ78D', owner: OWNER },
        rider.token
      )

      expect(response.status).toBe(422)
      expect(response.body).toMatchObject({
        message: 'Se ha excedido el límite de consultas.',
      })
      expect(runt.auths).toHaveLength(1)
    })
  )

  testEffect('sends the RUNT the rider IP the Cloudflare saw', () =>
    Effect.gen(function* () {
      const runt = runtResponds(RENEWED)
      const app = yield* makeTestApp({
        databaseUrl: databaseUrl,
        runtHttp: runt.layer,
        peerAddress: '162.158.12.7',
      })
      const rider = yield* signUp(app)
      const bikeId = yield* createBike(app, rider.token)

      const response = yield* app.fetch(
        `/api/bikes/${bikeId}/documents/refresh`,
        {
          method: 'POST',
          headers: {
            authorization: `Bearer ${rider.token}`,
            'content-type': 'application/json',
            'x-forwarded-for': '6.6.6.6, 181.50.1.2',
          },
          body: JSON.stringify({ plate: 'XYZ78D', owner: OWNER }),
        }
      )

      expect(response.status).toBe(200)
      expect(new Set(runt.forwardedFor)).toEqual(new Set(['181.50.1.2']))
    })
  )

  testEffect(
    'ignores a forwarded IP that did not come through Cloudflare',
    () =>
      Effect.gen(function* () {
        const runt = runtResponds(RENEWED)
        const app = yield* makeTestApp({
          databaseUrl: databaseUrl,
          runtHttp: runt.layer,
          peerAddress: '181.50.1.2',
        })
        const rider = yield* signUp(app)
        const bikeId = yield* createBike(app, rider.token)

        const response = yield* app.fetch(
          `/api/bikes/${bikeId}/documents/refresh`,
          {
            method: 'POST',
            headers: {
              authorization: `Bearer ${rider.token}`,
              'content-type': 'application/json',
              'x-forwarded-for': '6.6.6.6',
            },
            body: JSON.stringify({ plate: 'XYZ78D', owner: OWNER }),
          }
        )

        expect(response.status).toBe(200)
        expect(new Set(runt.forwardedFor)).toEqual(new Set(['181.50.1.2']))
      })
  )

  testEffect('answers 503 when the RUNT is unreachable', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({
        databaseUrl: databaseUrl,
        runtHttp: runtDown(),
      })
      const rider = yield* signUp(app)
      const bikeId = yield* createBike(app, rider.token)

      const response = yield* app.post(
        `/api/bikes/${bikeId}/documents/refresh`,
        { plate: 'XYZ78D', owner: OWNER },
        rider.token
      )

      expect(response.status).toBe(503)
    })
  )
})
