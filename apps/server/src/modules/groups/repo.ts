import { RideGroup, type RideGroupInput } from '@rodada/contracts'
import { Context, Effect, Layer, Option, Schema, Struct } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'

const StoredGroup = RideGroup.mapFields(Struct.omit(['url']))

const RosterEntry = Schema.Struct({ id: Schema.String, userId: Schema.String })

const StoredId = Schema.Struct({ id: Schema.String })

const Attempts = Schema.Struct({ count: Schema.Number })

export type SentPosition = {
  readonly lat: number
  readonly lon: number
  readonly ageS: number
  readonly stoppedS: number
}

export class GroupsRepo extends Context.Service<GroupsRepo>()(
  '@rodada/server/modules/groups/GroupsRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)

      const enter = Effect.fnUntraced(function* (
        userId: string,
        groupId: string
      ) {
        yield* sql`DELETE FROM ride_group_members WHERE user_id = ${userId}`
        yield* sql`
          INSERT INTO ride_group_members (group_id, user_id)
          VALUES (${groupId}, ${userId})
        `
      })

      return {
        create: Effect.fn('GroupsRepo.create')(
          function* (
            userId: string,
            id: string,
            input: RideGroupInput,
            code: string,
            hours: number
          ) {
            const meeting = input.meetingPoint
            const created = yield* sql`
              INSERT INTO ride_groups
                (id, name, code, meeting_name, meeting_lat, meeting_lon, expires_at)
              VALUES (
                ${id}, ${input.name}, ${code}, ${meeting?.name ?? null},
                ${meeting?.position?.lat ?? null}, ${meeting?.position?.lon ?? null},
                now() + make_interval(hours => ${hours})
              )
              ON CONFLICT (id) DO NOTHING
              RETURNING id
            `
            if (created.length === 0) return false
            yield* enter(userId, id)
            return true
          },
          sql.withTransaction,
          unexpected
        ),

        update: Effect.fn('GroupsRepo.update')(function* (
          id: string,
          input: RideGroupInput
        ) {
          const meeting = input.meetingPoint
          yield* sql`
            UPDATE ride_groups SET
              name = ${input.name},
              meeting_name = ${meeting?.name ?? null},
              meeting_lat = ${meeting?.position?.lat ?? null},
              meeting_lon = ${meeting?.position?.lon ?? null}
            WHERE id = ${id}
          `
        }, unexpected),

        join: Effect.fn('GroupsRepo.join')(
          function* (userId: string, code: string, maxMembers: number) {
            const group = yield* SqlSchema.findOneOption({
              Request: Schema.Void,
              Result: StoredId,
              execute: () => sql`
                SELECT id FROM ride_groups
                WHERE code = ${code} AND expires_at > now()
                  AND NOT EXISTS (
                    SELECT 1 FROM ride_group_bans b
                    WHERE b.group_id = ride_groups.id AND b.user_id = ${userId}
                  )
                FOR UPDATE
              `,
            })(undefined)
            if (Option.isNone(group)) return 'missing' as const
            const id = group.value.id
            const members = yield* sql<{ userId: string }>`
              SELECT user_id FROM ride_group_members WHERE group_id = ${id}
            `
            if (members.some((member) => member.userId === userId))
              return { id }
            if (members.length >= maxMembers) return 'full' as const
            yield* enter(userId, id)
            return { id }
          },
          sql.withTransaction,
          unexpected
        ),

        locate: Effect.fn('GroupsRepo.locate')(function* (
          userId: string,
          id: string,
          sentAt: number,
          position: SentPosition | null
        ) {
          yield* sql`
            UPDATE ride_group_members SET
              sent_at = ${sentAt},
              lat = ${position?.lat ?? null},
              lon = ${position?.lon ?? null},
              located_at = now() - make_interval(secs => ${position?.ageS ?? null}),
              stopped_s = ${position?.stoppedS ?? null}
            WHERE group_id = ${id} AND user_id = ${userId}
              AND (sent_at IS NULL OR sent_at <= ${sentAt})
          `
        }, unexpected),

        find: Effect.fn('GroupsRepo.find')(function* (
          userId: string,
          id: string
        ) {
          return yield* SqlSchema.findOneOption({
            Request: Schema.Void,
            Result: StoredGroup,
            execute: () => sql`
              SELECT g.id, g.name, g.code, me.id AS me,
                epoch_ms(g.expires_at) AS expires_at,
                CASE WHEN g.meeting_name IS NULL THEN NULL ELSE json_build_object(
                  'name', g.meeting_name,
                  'position', CASE WHEN g.meeting_lat IS NULL THEN NULL
                    ELSE json_build_object('lat', g.meeting_lat, 'lon', g.meeting_lon)
                  END
                ) END AS meeting_point,
                (
                  SELECT json_agg(json_build_object(
                    'id', m.id,
                    'name', u.name,
                    'organizer', m.place = 1,
                    'position', CASE WHEN m.located_at IS NULL THEN NULL
                      ELSE json_build_object(
                        'lat', m.lat,
                        'lon', m.lon,
                        'ageS', GREATEST(0, round(extract(epoch FROM now() - m.located_at))),
                        'stoppedS', m.stopped_s
                      )
                    END
                  ) ORDER BY m.place)
                  FROM (
                    SELECT *, row_number() OVER (ORDER BY joined_at, id) AS place
                    FROM ride_group_members WHERE group_id = g.id
                  ) m JOIN "user" u ON u.id = m.user_id
                ) AS members
              FROM ride_groups g
              JOIN ride_group_members me
                ON me.group_id = g.id AND me.user_id = ${userId}
              WHERE g.id = ${id} AND g.expires_at > now()
            `,
          })(undefined)
        }, unexpected),

        roster: Effect.fn('GroupsRepo.roster')(function* (id: string) {
          return yield* SqlSchema.findAll({
            Request: Schema.Void,
            Result: RosterEntry,
            execute: () => sql`
              SELECT m.id, m.user_id
              FROM ride_group_members m JOIN ride_groups g ON g.id = m.group_id
              WHERE g.id = ${id} AND g.expires_at > now()
              ORDER BY m.joined_at, m.id
            `,
          })(undefined)
        }, unexpected),

        leave: Effect.fn('GroupsRepo.leave')(
          function* (id: string, memberId: string) {
            yield* sql`SELECT id FROM ride_groups WHERE id = ${id} FOR UPDATE`
            yield* sql`DELETE FROM ride_group_members WHERE id = ${memberId}`
            yield* sql`
              DELETE FROM ride_groups g WHERE g.id = ${id} AND NOT EXISTS (
                SELECT 1 FROM ride_group_members m WHERE m.group_id = g.id
              )
            `
          },
          sql.withTransaction,
          unexpected
        ),

        expel: Effect.fn('GroupsRepo.expel')(
          function* (id: string, userId: string) {
            yield* sql`
              INSERT INTO ride_group_bans (group_id, user_id)
              VALUES (${id}, ${userId}) ON CONFLICT DO NOTHING
            `
            yield* sql`
              DELETE FROM ride_group_members
              WHERE group_id = ${id} AND user_id = ${userId}
            `
          },
          sql.withTransaction,
          unexpected
        ),

        end: Effect.fn('GroupsRepo.end')(function* (id: string) {
          yield* sql`DELETE FROM ride_groups WHERE id = ${id}`
        }, unexpected),

        countAttempt: Effect.fn('GroupsRepo.countAttempt')(function* (
          key: string,
          minutes: number
        ) {
          const attempts = yield* SqlSchema.findOne({
            Request: Schema.Void,
            Result: Attempts,
            execute: () => sql`
              INSERT INTO ride_group_attempts AS a (key, count, resets_at)
              VALUES (${key}, 1, now() + make_interval(mins => ${minutes}))
              ON CONFLICT (key) DO UPDATE SET
                count = CASE WHEN a.resets_at <= now() THEN 1 ELSE a.count + 1 END,
                resets_at = CASE WHEN a.resets_at <= now()
                  THEN EXCLUDED.resets_at ELSE a.resets_at END
              RETURNING count
            `,
          })(undefined)
          return attempts.count
        }, unexpected),

        sweep: Effect.fn('GroupsRepo.sweep')(function* () {
          yield* sql`
            DELETE FROM ride_groups g WHERE g.expires_at <= now() OR NOT EXISTS (
              SELECT 1 FROM ride_group_members m WHERE m.group_id = g.id
            )
          `
          yield* sql`DELETE FROM ride_group_attempts WHERE resets_at <= now()`
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(GroupsRepo, GroupsRepo.make)
}
