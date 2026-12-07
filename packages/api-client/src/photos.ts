import {
  InternalError,
  InvalidRequest,
  PHOTO_CONTENT_TYPE,
  StopNotFound,
  StopPhoto,
  Unauthorized,
} from '@rodada/contracts'
import { Option, Schema } from 'effect'
import { ApiDefect, type ApiClientOptions } from './client.ts'

export interface StopPhotoTarget {
  readonly rideId: string
  readonly stopId: string
  readonly photoId: string
}

export type UploadStopPhotoError =
  | StopNotFound
  | Unauthorized
  | InvalidRequest
  | InternalError
  | ApiDefect

const decodePhoto = Schema.decodeUnknownSync(Schema.fromJsonString(StopPhoto))

const decodeError = Schema.decodeUnknownOption(
  Schema.fromJsonString(
    Schema.Union([StopNotFound, Unauthorized, InvalidRequest, InternalError])
  )
)

export const stopPhotoPath = (target: StopPhotoTarget) =>
  `/api/rides/${target.rideId}/stops/${target.stopId}/photos/${target.photoId}`

export const photoPath = (photoId: string) => `/api/photos/${photoId}`

export const uploadStopPhoto = async (
  { baseUrl, headers }: ApiClientOptions,
  target: StopPhotoTarget,
  body: Blob | ArrayBuffer | Uint8Array<ArrayBuffer>,
  signal?: AbortSignal
): Promise<StopPhoto> => {
  const response = await fetch(new URL(stopPhotoPath(target), baseUrl), {
    method: 'PUT',
    headers: {
      ...(await headers?.()),
      'content-type': PHOTO_CONTENT_TYPE,
    },
    body,
    ...(signal && { signal }),
  }).catch((cause: unknown) => {
    throw new ApiDefect({ cause })
  })
  const text = await response.text()
  if (response.ok) return decodePhoto(text)
  const error = decodeError(text)
  if (Option.isSome(error)) throw error.value
  throw new ApiDefect({ cause: { status: response.status, body: text } })
}
