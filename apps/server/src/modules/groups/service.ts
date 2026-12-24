import {
  NotGroupOrganizer,
  RideGroupFull,
  type RideGroupInput,
  RideGroupNotFound,
  type RideGroupSync,
  TooManyCodeAttempts,
} from '@rodada/contracts'
import { Context, Effect, Layer, Option, Schedule } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { env } from '../../config/env.ts'
import { CODE_ALPHABET, CODE_LENGTH, normalizeCode } from './code.ts'
import { GroupsRepo } from './repo.ts'

const GROUP_HOURS = 12

const MAX_SECONDS = GROUP_HOURS * 3600

const MAX_MEMBERS = 30

const ATTEMPTS = { minutes: 10, perUser: 10, perIp: 100 } as const

export class Groups extends Context.Service<Groups>()(
  '@rodada/server/modules/groups/Groups',
  {
    make: Effect.gen(function* () {
      const repo = yield* GroupsRepo
      const random = yield* SecureRandom.SecureRandom
      const publicUrl = yield* env.betterAuthUrl

      yield* repo.sweep().pipe(
        Effect.catchTag('InternalError', () => Effect.void),
        Effect.repeat(Schedule.spaced('5 minutes')),
        Effect.forkScoped
      )

      const newCode = Effect.map(
        Effect.replicateEffect(
          random.intBetween(0, CODE_ALPHABET.length, { halfOpen: true }),
          CODE_LENGTH
        ),
        (picks) => picks.map((pick) => CODE_ALPHABET.charAt(pick)).join('')
      )

      const read = Effect.fnUntraced(function* (userId: string, id: string) {
        const group = yield* repo.find(userId, id)
        if (Option.isNone(group)) return yield* new RideGroupNotFound()
        return {
          ...group.value,
          url: new URL(`/g/${group.value.code}`, publicUrl).href,
        }
      })

      const membership = Effect.fnUntraced(function* (
        userId: string,
        id: string
      ) {
        const roster = yield* repo.roster(id)
        const me = roster.find((member) => member.userId === userId)
        if (me === undefined) return yield* new RideGroupNotFound()
        return { roster, me, organizes: roster[0] === me }
      })

      const limitAttempts = Effect.fnUntraced(function* (
        userId: string,
        ip: Option.Option<string>
      ) {
        const byUser = yield* repo.countAttempt(
          `user:${userId}`,
          ATTEMPTS.minutes
        )
        if (byUser > ATTEMPTS.perUser) return yield* new TooManyCodeAttempts()
        if (Option.isNone(ip)) return undefined
        const byIp = yield* repo.countAttempt(
          `ip:${ip.value}`,
          ATTEMPTS.minutes
        )
        if (byIp > ATTEMPTS.perIp) return yield* new TooManyCodeAttempts()
        return undefined
      })

      return {
        save: Effect.fn('Groups.save')(function* (
          userId: string,
          id: string,
          input: RideGroupInput
        ) {
          const code = yield* newCode
          if (yield* repo.create(userId, id, input, code, GROUP_HOURS))
            return yield* read(userId, id)
          const { organizes } = yield* membership(userId, id)
          if (!organizes) return yield* new NotGroupOrganizer()
          yield* repo.update(id, input)
          return yield* read(userId, id)
        }),

        join: Effect.fn('Groups.join')(function* (
          userId: string,
          ip: Option.Option<string>,
          code: string
        ) {
          yield* limitAttempts(userId, ip)
          const joined = yield* repo.join(
            userId,
            normalizeCode(code),
            MAX_MEMBERS
          )
          if (joined === 'missing') return yield* new RideGroupNotFound()
          if (joined === 'full') return yield* new RideGroupFull()
          return yield* read(userId, joined.id)
        }),

        sync: Effect.fn('Groups.sync')(function* (
          userId: string,
          id: string,
          sync: RideGroupSync
        ) {
          const position = sync.position && {
            lat: sync.position.lat,
            lon: sync.position.lon,
            ageS: Math.min(
              MAX_SECONDS,
              Math.max(0, (sync.sentAt - sync.position.at) / 1000)
            ),
            stoppedS: Math.min(MAX_SECONDS, sync.position.stoppedS),
          }
          yield* repo.locate(userId, id, sync.sentAt, position)
          return yield* read(userId, id)
        }),

        removeMember: Effect.fn('Groups.removeMember')(function* (
          userId: string,
          id: string,
          memberId: string
        ) {
          const { roster, me, organizes } = yield* membership(userId, id)
          if (memberId === me.id) return yield* repo.leave(id, me.id)
          if (!organizes) return yield* new NotGroupOrganizer()
          const target = roster.find((member) => member.id === memberId)
          if (target === undefined) return yield* new RideGroupNotFound()
          return yield* repo.expel(id, target.userId)
        }),

        end: Effect.fn('Groups.end')(function* (userId: string, id: string) {
          const { organizes } = yield* membership(userId, id)
          if (!organizes) return yield* new NotGroupOrganizer()
          return yield* repo.end(id)
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Groups, Groups.make)
}
