import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { INVITE_PAGE, INVITE_PAGE_HEADERS } from './page.ts'
import { Groups } from './service.ts'

export const GroupsHandlers = HttpApiBuilder.group(Api, 'groups', (handlers) =>
  Effect.gen(function* () {
    const groups = yield* Groups
    return handlers
      .handle('save', ({ params, payload }) =>
        CurrentUser.use((current) =>
          groups.save(current.userId, params.id, payload)
        )
      )
      .handle('join', ({ payload, request }) =>
        CurrentUser.use((current) =>
          groups.join(current.userId, request.remoteAddress, payload.code)
        )
      )
      .handle('sync', ({ params, payload }) =>
        CurrentUser.use((current) =>
          groups.sync(current.userId, params.id, payload)
        )
      )
      .handle('removeMember', ({ params }) =>
        CurrentUser.use((current) =>
          groups.removeMember(current.userId, params.id, params.memberId)
        )
      )
      .handle('end', ({ params }) =>
        CurrentUser.use((current) => groups.end(current.userId, params.id))
      )
  })
)

export const GroupsRoutes = HttpRouter.use((router) =>
  router.add(
    'GET',
    '/g/:code',
    Effect.succeed(
      HttpServerResponse.html(INVITE_PAGE).pipe(
        HttpServerResponse.setHeaders(INVITE_PAGE_HEADERS)
      )
    )
  )
)
