import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from 'effect/http-api'
import { Uuid } from '../../schema.ts'
import { Authentication } from '../auth/contract.ts'
import { StopPhoto } from '../rides/contract.ts'

export const PHOTO_CONTENT_TYPE = 'image/jpeg'

export const PHOTO_MAX_BYTES = 8 * 1024 * 1024

export class StopNotFound extends Schema.TaggedError<StopNotFound>()(
  'StopNotFound',
  {},
  { httpApiStatus: 404 }
) {}

export class PhotoNotFound extends Schema.TaggedError<PhotoNotFound>()(
  'PhotoNotFound',
  {},
  { httpApiStatus: 404 }
) {}

export const PhotosApi = HttpApiGroup.make('photos')
  .add(
    HttpApiEndpoint.put(
      'upload',
      '/api/rides/:rideId/stops/:stopId/photos/:photoId',
      {
        params: { rideId: Uuid, stopId: Uuid, photoId: Uuid },
        payload: HttpApiSchema.StreamUint8Array({
          contentType: PHOTO_CONTENT_TYPE,
          maxBytes: PHOTO_MAX_BYTES,
        }),
        success: StopPhoto,
        error: StopNotFound,
      }
    )
  )
  .add(
    HttpApiEndpoint.get('get', '/api/photos/:photoId', {
      params: { photoId: Uuid },
      success: Schema.Uint8Array.pipe(
        HttpApiSchema.asUint8Array({ contentType: PHOTO_CONTENT_TYPE })
      ),
      error: PhotoNotFound,
    })
  )
  .add(
    HttpApiEndpoint.delete('remove', '/api/photos/:photoId', {
      params: { photoId: Uuid },
      error: PhotoNotFound,
    })
  )
  .middleware(Authentication)
