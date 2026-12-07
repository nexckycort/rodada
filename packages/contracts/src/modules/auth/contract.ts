import { Context, Schema } from 'effect'
import {
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiMiddleware,
  HttpApiSecurity,
} from 'effect/http-api'
import { InternalError } from '../../errors.ts'
import { EpochMillis } from '../../schema.ts'

export const User = Schema.Struct({
  id: Schema.String,
  email: Schema.String,
  name: Schema.String,
  image: Schema.NullOr(Schema.String),
  emailVerified: Schema.Boolean,
  createdAt: EpochMillis,
})
export type User = typeof User.Type

export class Unauthorized extends Schema.TaggedError<Unauthorized>()(
  'Unauthorized',
  {},
  { httpApiStatus: 401 }
) {}

export class CurrentUser extends Context.Service<
  CurrentUser,
  {
    readonly userId: string
    readonly sessionId: string
    readonly user: User
  }
>()('@rodada/contracts/modules/auth/CurrentUser') {}

export class Authentication extends HttpApiMiddleware.Service<
  Authentication,
  { provides: CurrentUser }
>()('@rodada/contracts/modules/auth/Authentication', {
  error: [Unauthorized, InternalError],
  security: { bearer: HttpApiSecurity.bearer },
}) {}

export const AuthApi = HttpApiGroup.make('auth')
  .add(HttpApiEndpoint.get('me', '/api/me', { success: User }))
  .middleware(Authentication)
