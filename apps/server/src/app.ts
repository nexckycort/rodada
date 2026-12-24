import { BunCrypto } from '@effect/platform-bun'
import { Api } from '@rodada/contracts'
import { Layer } from 'effect'
import { HttpApiBuilder, HttpApiScalar } from 'effect/http-api'
import { DatabaseLive } from './infrastructure/db/client.ts'
import { ClientIpMiddleware } from './infrastructure/http/client-ip.ts'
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
import { Mailer } from './modules/auth/mailer.ts'
import { Auth } from './modules/auth/service.ts'
import { BikesHandlers } from './modules/bikes/http.ts'
import { BikesRepo } from './modules/bikes/repo.ts'
import { Bikes } from './modules/bikes/service.ts'
import { CaptchaSolver } from './modules/documents/captcha-solver.ts'
import { DocumentsHandlers } from './modules/documents/http.ts'
import { DocumentsRepo } from './modules/documents/repo.ts'
import { Runt, RuntHttp } from './modules/documents/runt.ts'
import { Documents } from './modules/documents/service.ts'
import { EmergencyHandlers } from './modules/emergency/http.ts'
import { EmergencyRepo } from './modules/emergency/repo.ts'
import { Emergency } from './modules/emergency/service.ts'
import { FinesHandlers } from './modules/fines/http.ts'
import { FinesRepo } from './modules/fines/repo.ts'
import { Fines } from './modules/fines/service.ts'
import { Simit, SimitHttp } from './modules/fines/simit.ts'
import { GarageHandlers } from './modules/garage/http.ts'
import { GarageRepo } from './modules/garage/repo.ts'
import { Garage } from './modules/garage/service.ts'
import { GroupsHandlers, GroupsRoutes } from './modules/groups/http.ts'
import { GroupsRepo } from './modules/groups/repo.ts'
import { Groups } from './modules/groups/service.ts'
import { LiveHandlers, LiveRoutes } from './modules/live/http.ts'
import { LiveRepo } from './modules/live/repo.ts'
import { Live } from './modules/live/service.ts'
import { PhotosHandlers } from './modules/photos/http.ts'
import { PhotosRepo } from './modules/photos/repo.ts'
import { Photos } from './modules/photos/service.ts'
import { PhotoStore } from './modules/photos/store.ts'
import { PicoYPlacaHandlers } from './modules/pico-y-placa/http.ts'
import { PicoYPlaca } from './modules/pico-y-placa/service.ts'
import { RidesHandlers } from './modules/rides/http.ts'
import { RidesRepo } from './modules/rides/repo.ts'
import { Rides } from './modules/rides/service.ts'
import { GraphHopperEngine } from './modules/routing/graphhopper.ts'
import { RoutingHandlers } from './modules/routing/http.ts'
import { PlaceSearch } from './modules/routing/photon.ts'
import { RoutingRepo } from './modules/routing/repo.ts'
import { RoutingHttp } from './modules/routing/routing-http.ts'
import { Routing } from './modules/routing/service.ts'
import { SyncHandlers } from './modules/sync/http.ts'
import { SyncRepo } from './modules/sync/repo.ts'
import { Sync } from './modules/sync/service.ts'

const Repositories = Layer.mergeAll(
  BikesRepo.layer,
  RidesRepo.layer,
  PhotosRepo.layer,
  DocumentsRepo.layer,
  FinesRepo.layer,
  GarageRepo.layer,
  SyncRepo.layer,
  LiveRepo.layer,
  GroupsRepo.layer,
  EmergencyRepo.layer,
  RoutingRepo.layer
).pipe(Layer.provide(DatabaseLive))

const Services = Layer.mergeAll(
  Bikes.layer,
  Rides.layer,
  Photos.layer,
  Documents.layer,
  Fines.layer,
  Garage.layer,
  Sync.layer,
  Live.layer,
  Groups.layer,
  PicoYPlaca.layer,
  Emergency.layer,
  Routing.layer
).pipe(
  Layer.provide([
    Repositories,
    PhotoStore.layerDisk,
    Runt.layer,
    Simit.layer,
    GraphHopperEngine,
    PlaceSearch.layerPhoton,
  ])
)

const ApiRoutes = HttpApiBuilder.layer(Api, {
  openapiPath: '/openapi.json',
}).pipe(
  Layer.provide([
    AuthHandlers,
    BikesHandlers,
    RidesHandlers,
    PhotosHandlers,
    DocumentsHandlers,
    FinesHandlers,
    GarageHandlers,
    SyncHandlers,
    LiveHandlers,
    GroupsHandlers,
    PicoYPlacaHandlers,
    EmergencyHandlers,
    RoutingHandlers,
  ]),
  Layer.provide([RequestValidationLive, ErrorBoundaryLive, AuthenticationLive])
)

export const AppRoutesWithoutClients = Layer.mergeAll(
  Layer.mergeAll(ApiRoutes, LiveRoutes, GroupsRoutes).pipe(
    Layer.provide(Services)
  ),
  BetterAuthRoutes,
  HealthRoutes,
  HttpApiScalar.layer(Api, { path: '/docs' }),
  RequestIdMiddleware,
  CorsMiddleware,
  ClientIpMiddleware
).pipe(
  Layer.provide(Auth.layer.pipe(Layer.provide(PhotoStore.layerDisk))),
  Layer.provide(ErrorCapture.layerLog),
  Layer.provide(BunCrypto.layerSecureRandom)
)

export const AppRoutes = AppRoutesWithoutClients.pipe(
  Layer.provide([
    RuntHttp.layer,
    CaptchaSolver.layer,
    SimitHttp.layer,
    RoutingHttp.layer,
    Mailer.layer,
    DatabaseLive,
  ])
)
