import { BunCrypto } from '@effect/platform-bun'
import { Api } from '@rodada/contracts'
import { Layer } from 'effect'
import { HttpApiBuilder, HttpApiScalar } from 'effect/http-api'
import { DatabaseLive } from './infrastructure/db/client.ts'
import { CorsMiddleware } from './infrastructure/http/cors.ts'
import {
  ErrorBoundaryLive,
  ErrorCapture,
  RequestValidationLive,
} from './infrastructure/http/errors.ts'
import { HealthRoutes } from './infrastructure/http/health.ts'
import { RequestIdMiddleware } from './infrastructure/http/request-id.ts'
import { AuthenticationLive } from './modules/auth/authentication.ts'
import { AuthHandlers, BetterAuthRoutes } from './modules/auth/http.ts'
import { Auth } from './modules/auth/service.ts'
import { BikesHandlers } from './modules/bikes/http.ts'
import { BikesRepo } from './modules/bikes/repo.ts'
import { Bikes } from './modules/bikes/service.ts'
import { PhotosHandlers } from './modules/photos/http.ts'
import { PhotosRepo } from './modules/photos/repo.ts'
import { Photos } from './modules/photos/service.ts'
import { PhotoStore } from './modules/photos/store.ts'
import { RidesHandlers } from './modules/rides/http.ts'
import { RidesRepo } from './modules/rides/repo.ts'
import { Rides } from './modules/rides/service.ts'

const Repositories = Layer.mergeAll(
  BikesRepo.layer,
  RidesRepo.layer,
  PhotosRepo.layer
).pipe(Layer.provide(DatabaseLive))

const Services = Layer.mergeAll(Bikes.layer, Rides.layer, Photos.layer).pipe(
  Layer.provide([Repositories, PhotoStore.layerDisk])
)

const ApiRoutes = HttpApiBuilder.layer(Api, {
  openapiPath: '/openapi.json',
}).pipe(
  Layer.provide([AuthHandlers, BikesHandlers, RidesHandlers, PhotosHandlers]),
  Layer.provide([RequestValidationLive, ErrorBoundaryLive, AuthenticationLive]),
  Layer.provide(Services)
)

export const AppRoutes = Layer.mergeAll(
  ApiRoutes,
  BetterAuthRoutes,
  HealthRoutes,
  HttpApiScalar.layer(Api, { path: '/docs' }),
  RequestIdMiddleware,
  CorsMiddleware
).pipe(
  Layer.provide(Auth.layer),
  Layer.provide(ErrorCapture.layerLog),
  Layer.provide(BunCrypto.layerSecureRandom)
)
