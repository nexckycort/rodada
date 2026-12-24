import { createHmac } from 'node:crypto'
import {
  type EmergencyClear,
  type EmergencyInput,
  EmergencyLimitReached,
  EmergencyNotFound,
  EmergencyTooOld,
  EmergencyUnavailable,
} from '@rodada/contracts'
import { Clock, Context, Effect, Layer, Redacted } from 'effect'
import { env } from '../../config/env.ts'
import { Mailer } from '../auth/mailer.ts'
import { alertLetter, clearLetter } from './letter.ts'
import { EmergencyRepo } from './repo.ts'

type Rider = { readonly id: string; readonly name: string }

type Outcome = 'sent' | 'limited' | 'failed'

const TOO_OLD_MS = 6 * 60 * 60 * 1000

export class Emergency extends Context.Service<Emergency>()(
  '@rodada/server/modules/emergency/Emergency',
  {
    make: Effect.gen(function* () {
      const repo = yield* EmergencyRepo
      const mailer = yield* Mailer
      const secret = yield* env.betterAuthSecret

      const hash = (email: string) =>
        createHmac('sha256', Redacted.value(secret))
          .update(`emergency:${email}`)
          .digest('hex')

      const deliver = Effect.fn('Emergency.deliver')(function* (
        id: string,
        kind: 'alert' | 'clear',
        email: string,
        letter: { readonly subject: string; readonly text: string }
      ) {
        const recipient = hash(email)
        const claim = yield* kind === 'alert'
          ? repo.claimAlert(id, recipient)
          : repo.claimClear(id, recipient)
        if (claim !== 'claimed') return claim
        return yield* mailer.send({ to: email, ...letter }).pipe(
          Effect.as<Outcome>('sent'),
          Effect.catchTag('MailNotSent', () =>
            repo.release(id, recipient, kind).pipe(Effect.as('failed' as const))
          )
        )
      }, Effect.uninterruptible)

      const deliverAll = Effect.fn('Emergency.deliverAll')(function* (
        id: string,
        kind: 'alert' | 'clear',
        emails: readonly string[],
        letter: { readonly subject: string; readonly text: string }
      ) {
        const unique = [...new Set(emails.map((email) => email.toLowerCase()))]
        const outcomes = yield* Effect.forEach(
          unique,
          (email) => deliver(id, kind, email, letter),
          { concurrency: 'unbounded' }
        )
        const count = (wanted: Outcome) =>
          outcomes.filter((outcome) => outcome === wanted).length
        const failed = count('failed')
        if (failed === outcomes.length) return yield* new EmergencyUnavailable()
        return { sent: count('sent'), limited: count('limited'), failed }
      })

      return {
        alert: Effect.fn('Emergency.alert')(function* (
          rider: Rider,
          id: string,
          input: EmergencyInput
        ) {
          const now = yield* Clock.currentTimeMillis
          if (now - input.happenedAt > TOO_OLD_MS)
            return yield* new EmergencyTooOld()
          const opened = yield* repo.open(rider.id, id)
          if (opened === 'foreign') return yield* new EmergencyNotFound()
          if (opened === 'limited') return yield* new EmergencyLimitReached()
          return yield* deliverAll(
            id,
            'alert',
            input.emails,
            alertLetter(rider.name, input, now)
          )
        }),

        allClear: Effect.fn('Emergency.allClear')(function* (
          rider: Rider,
          id: string,
          input: EmergencyClear
        ) {
          if (!(yield* repo.owns(rider.id, id)))
            return yield* new EmergencyNotFound()
          return yield* deliverAll(
            id,
            'clear',
            input.emails,
            clearLetter(rider.name, input.language)
          )
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Emergency, Emergency.make)
}
