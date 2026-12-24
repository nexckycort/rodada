import { themes } from '@rodada/theme'
import { AppState } from 'react-native'
import { queryClient } from '../components/query-client'
import { useGuidance } from '../guidance/guidance-store'
import { formatDistance } from '../i18n/format'
import { language, locale, strings } from '../i18n/strings'
import { MAP_STYLES } from '../map/ride-map-props'
import { recoverActiveRide, useRecorder } from '../recording/recorder'
import { rideKeys } from '../rides/queries'
import {
  isTestDrive,
  startFollowing,
  stopFollowing,
  useFollow,
} from '../routes/follow-store'
import { routeKeys } from '../routes/queries'
import { usePreferences } from '../settings/preferences'
import { listRoutes } from '../storage/planned-routes'
import { CarProblem, routeTo } from './go-to'
import { type CarAction, carNative } from './native'
import { carSnapshot } from './snapshot'
import { startTestDrive, stopTestDrive } from './test-drive'

const current: { drive: Promise<void> | null } = { drive: null }

export const driveCar = () => {
  current.drive ??= drive().finally(() => {
    current.drive = null
  })
  return current.drive
}

const drive = async () => {
  if (carNative === null) return
  const screen = carNative
  const leaving = { now: () => {} }
  const left = new Promise<void>((resolve) => {
    leaving.now = resolve
  })
  const actions = screen.addListener('onAction', (action) => {
    if (action.type === 'disconnect') return leaving.now()
    void act(action).catch((error: unknown) =>
      screen.toast(
        error instanceof CarProblem ? error.message : strings.plan.errors.failed
      )
    )
  })
  screen.configure(carConfig())
  const show = () =>
    screen.show(
      carSnapshot(
        {
          recorder: useRecorder.getState(),
          guidance: useGuidance.getState(),
          session: useFollow.getState().session,
          testing: isTestDrive(),
          now: Date.now(),
        },
        { strings, locale, units: usePreferences.getState().units }
      )
    )
  const draw = () =>
    screen.draw(
      useFollow
        .getState()
        .session?.line.points.flatMap((point) => [point.lon, point.lat]) ?? []
    )
  const subscriptions = [
    useRecorder.subscribe(show),
    useGuidance.subscribe(show),
    useFollow.subscribe((state, previous) => {
      show()
      if (state.session?.line !== previous.session?.line) draw()
    }),
    () => actions.remove(),
  ]
  screen.attach()
  draw()
  show()
  void recoverActiveRide()
  await left
  subscriptions.forEach((unsubscribe) => unsubscribe())
  await stopTestDrive()
}

const act = async ({ type, value }: CarAction) => {
  const recorder = useRecorder.getState()
  if (type === 'start') return startRide()
  if (type === 'pause') return recorder.pause()
  if (type === 'resume') return recorder.resume()
  if (type === 'finish') return finishRide()
  if (type === 'routes') return showRoutes()
  if (type === 'follow' && value !== null) return follow(value)
  if (type === 'stopFollowing') return stopFollowing()
  if (type === 'navigate' && value !== null) return navigate(value)
  if (type === 'testDrive') return testDrive()
}

const startRide = async () => {
  if (useRecorder.getState().status !== 'idle') return
  if (AppState.currentState === 'active')
    return useRecorder
      .getState()
      .start()
      .catch(() => problem(strings.rides.record.startError))
  if (!carNative?.startRide()) problem(strings.car.needsPhone)
}

const finishRide = async () => {
  await useRecorder
    .getState()
    .finish()
    .catch(() => problem(strings.recording.finishError))
  await queryClient.invalidateQueries({ queryKey: rideKeys.all })
}

const showRoutes = async () => {
  const routes = await listRoutes()
  const { units } = usePreferences.getState()
  carNative?.list(
    routes.map((route) => ({
      id: route.id,
      name: route.name,
      detail: formatDistance(route.distanceM, locale, units),
    }))
  )
}

const follow = async (routeId: string) => {
  await startFollowing(routeId).catch(() => problem(strings.routes.followError))
  if (!isTestDrive()) await startRide()
}

const navigate = async (uri: string) => {
  const routeId = await routeTo(uri)
  await queryClient.invalidateQueries({ queryKey: routeKeys.all })
  await follow(routeId)
}

const testDrive = () => {
  startTestDrive()
  carNative?.toast(strings.car.testDrive)
}

const problem = (text: string) => {
  throw new CarProblem(text)
}

const carConfig = () => ({
  language,
  light: paletteOf('light'),
  dark: paletteOf('dark'),
  texts: {
    start: strings.rides.record.start,
    pause: strings.rides.record.pause,
    resume: strings.rides.record.resume,
    finish: strings.rides.record.finish,
    routes: strings.routes.title,
    routesTitle: strings.routes.pick,
    stopFollowing: strings.car.stopFollowing,
    noRoutes: strings.car.noRoutes,
    finishTitle: strings.car.finishTitle,
    finishBody: strings.car.finishBody,
    keepRiding: strings.car.keepRiding,
    allowOnPhone: strings.car.allowOnPhone,
    needsPhone: strings.car.needsPhone,
    rideChannel: strings.car.rideChannel,
    rideNotice: strings.recording.notificationTitle,
    turnChannel: strings.car.turnChannel,
    mapCredit: strings.common.map.attribution,
  },
})

const paletteOf = (name: keyof typeof themes) => {
  const colors = themes[name]
  return {
    style: MAP_STYLES[name],
    card: colors.card,
    foreground: colors.foreground,
    muted: colors.mutedForeground,
    route: colors.stop,
    routeCasing: colors.stopForeground,
    rider: colors.routeEnd,
    riderCasing: colors.routeCasing,
  }
}
