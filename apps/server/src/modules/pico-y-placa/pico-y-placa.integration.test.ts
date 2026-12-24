import { expect } from 'bun:test'
import { PicoYPlacaRules } from '@rodada/contracts'
import { PICO_Y_PLACA_RULES } from '@rodada/core'
import { Effect, Schema } from 'effect'
import { makeTestApp } from '../../../testkit/app.ts'
import { testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'

const databaseUrl = testDatabase()

const decodeRules = Schema.decodeUnknownEffect(PicoYPlacaRules)

testEffect('serves the same rules the app ships with, without an account', () =>
  Effect.gen(function* () {
    const app = yield* makeTestApp({ databaseUrl })

    const response = yield* app.get('/api/pico-y-placa')

    expect(response.status).toBe(200)
    expect(yield* decodeRules(response.body)).toEqual(PICO_Y_PLACA_RULES)
  })
)

testEffect('is read only', () =>
  Effect.gen(function* () {
    const app = yield* makeTestApp({ databaseUrl })

    const response = yield* app.put('/api/pico-y-placa', PICO_Y_PLACA_RULES)

    expect(response.status).toBe(404)
  })
)
