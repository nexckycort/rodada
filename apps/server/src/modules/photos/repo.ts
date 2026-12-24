import { Context, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'

export interface PhotoTarget {
  readonly userId: string
  readonly rideId: string
  readonly stopId: string
  readonly photoId: string
}

export class PhotosRepo extends Context.Service<PhotosRepo>()(
  '@rodada/server/modules/photos/PhotosRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)

      return {
        claim: Effect.fn('PhotosRepo.claim')(function* (
          target: PhotoTarget,
          sizeBytes: number
        ) {
          const rows = yield* sql`
            INSERT INTO stop_photos (id, user_id, ride_id, stop_id, size_bytes)
            SELECT ${target.photoId}, r.user_id, s.ride_id, s.id, ${sizeBytes}
            FROM ride_stops s JOIN rides r ON r.id = s.ride_id
            WHERE s.ride_id = ${target.rideId}
              AND s.id = ${target.stopId}
              AND r.user_id = ${target.userId}
            ON CONFLICT (id) DO UPDATE SET size_bytes = EXCLUDED.size_bytes
            WHERE stop_photos.user_id = EXCLUDED.user_id
              AND stop_photos.ride_id = EXCLUDED.ride_id
              AND stop_photos.stop_id = EXCLUDED.stop_id
            RETURNING id
          `
          return rows.length > 0
        }, unexpected),

        owns: Effect.fn('PhotosRepo.owns')(function* (
          userId: string,
          photoId: string
        ) {
          const rows = yield* sql`
            SELECT id FROM stop_photos WHERE id = ${photoId} AND user_id = ${userId}
          `
          return rows.length > 0
        }, unexpected),

        remove: Effect.fn('PhotosRepo.remove')(function* (
          userId: string,
          photoId: string
        ) {
          const rows = yield* sql`
            DELETE FROM stop_photos WHERE id = ${photoId} AND user_id = ${userId}
            RETURNING id
          `
          return rows.length > 0
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(PhotosRepo, PhotosRepo.make)
}
