import { language, strings } from '../i18n/strings'
import { api } from '../lib/api'
import { hasBackend } from '../lib/backend'
import { currentPosition } from '../map/current-position'
import { planErrorText } from '../plan/plan-text'
import { toNewRoute } from '../plan/planned-route'
import { saveRoute } from '../storage/planned-routes'
import { type Destination, parseDestination } from './destination'
import { carNative } from './native'

const CURVES = 'direct'

export const routeTo = async (uri: string) => {
  const destination = parseDestination(uri)
  if (destination === null) throw new CarProblem(strings.car.notFound)
  if (!hasBackend) throw new CarProblem(strings.car.noPlanning)
  carNative?.toast(strings.car.searching)
  const origin =
    carNative?.position() ?? (await currentPosition(false).catch(() => null))
  if (origin === null)
    throw new CarProblem(strings.rides.record.shareLocationError)
  return planTo(destination, { lat: origin.lat, lon: origin.lon }).catch(
    (error: unknown) => {
      if (error instanceof CarProblem) throw error
      throw new CarProblem(planErrorText(error, 'oneWay', strings.plan.errors))
    }
  )
}

export class CarProblem extends Error {}

const planTo = async (
  destination: Destination,
  origin: { readonly lat: number; readonly lon: number }
) => {
  const place = await locate(destination, origin)
  if (place === undefined) throw new CarProblem(strings.car.notFound)
  const avoid = { ...destination.avoid, unpaved: true }
  const planned = await api.routing.plan.request({
    payload: {
      origin,
      trip: { type: 'oneWay', stops: [{ lat: place.lat, lon: place.lon }] },
      curves: CURVES,
      avoid,
      language,
    },
  })
  const route = toNewRoute(
    planned,
    { curves: CURVES, avoid },
    place.name === null
      ? strings.plan.names.planned
      : strings.plan.names.to(place.name)
  )
  if (route === null) throw new CarProblem(strings.plan.errors.failed)
  return saveRoute(route)
}

const locate = async (
  { point, query }: Destination,
  near: { readonly lat: number; readonly lon: number }
) => {
  if (point !== null) return { ...point, name: query }
  const found = await api.routing.places.request({
    query: { q: (query ?? '').slice(0, 80), language, ...near },
  })
  return found.data[0]
}
