import { HttpApi } from 'effect/http-api'
import { ErrorBoundary, RequestValidation } from './errors.ts'
import { AuthApi } from './modules/auth/contract.ts'
import { BikesApi } from './modules/bikes/contract.ts'
import { DocumentsApi } from './modules/documents/contract.ts'
import { FinesApi } from './modules/fines/contract.ts'
import { MaintenanceApi } from './modules/maintenance/contract.ts'
import { PhotosApi } from './modules/photos/contract.ts'
import { RidesApi } from './modules/rides/contract.ts'

export const Api = HttpApi.make('RodadaApi')
  .add(AuthApi)
  .add(BikesApi)
  .add(RidesApi)
  .add(PhotosApi)
  .add(DocumentsApi)
  .add(FinesApi)
  .add(MaintenanceApi)
  .middleware(RequestValidation)
  .middleware(ErrorBoundary)
