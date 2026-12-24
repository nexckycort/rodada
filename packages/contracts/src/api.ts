import { HttpApi } from 'effect/http-api'
import { ErrorBoundary, RequestValidation } from './errors.ts'
import { AuthApi } from './modules/auth/contract.ts'
import { BikesApi } from './modules/bikes/contract.ts'
import { DocumentsApi } from './modules/documents/contract.ts'
import { EmergencyApi } from './modules/emergency/contract.ts'
import { FinesApi } from './modules/fines/contract.ts'
import { GarageApi } from './modules/garage/contract.ts'
import { GroupsApi } from './modules/groups/contract.ts'
import { LiveApi } from './modules/live/contract.ts'
import { PhotosApi } from './modules/photos/contract.ts'
import { PicoYPlacaApi } from './modules/pico-y-placa/contract.ts'
import { RidesApi } from './modules/rides/contract.ts'
import { RoutingApi } from './modules/routing/contract.ts'
import { SyncApi } from './modules/sync/contract.ts'

export const Api = HttpApi.make('RodadaApi')
  .add(AuthApi)
  .add(BikesApi)
  .add(RidesApi)
  .add(PhotosApi)
  .add(DocumentsApi)
  .add(FinesApi)
  .add(GarageApi)
  .add(SyncApi)
  .add(LiveApi)
  .add(GroupsApi)
  .add(PicoYPlacaApi)
  .add(EmergencyApi)
  .add(RoutingApi)
  .middleware(RequestValidation)
  .middleware(ErrorBoundary)
