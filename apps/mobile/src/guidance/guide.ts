import {
  type GuideVoice,
  guideVoice,
  type NavigationState,
  navigationOf,
  resumeOn,
  spliceRoute,
  stepGuide,
} from '@rodada/core'
import { language, locale, strings } from '../i18n/strings'
import { api } from '../lib/api'
import { hasBackend } from '../lib/backend'
import { toRouteSteps } from '../plan/planned-route'
import { useRecorder } from '../recording/recorder'
import type { FollowSession } from '../routes/follow-session'
import { reroute, useFollow } from '../routes/follow-store'
import { usePreferences } from '../settings/preferences'
import { NO_GUIDANCE, useGuidance } from './guidance-store'
import { cueText, spokenDistance, wayBackText } from './guidance-text'
import {
  afterAttempt,
  type Attempts,
  detourRequest,
  failureOf,
  isDue,
  NO_ATTEMPTS,
  settled,
} from './recalculation'
import { hush, interrupt, say } from './speech'

const LATE_MS = 15_000

const ANSWER_LIMIT_MS = 20_000

const memory: {
  voice: GuideVoice | null
  attempts: Attempts
  asking: boolean
} = { voice: null, attempts: NO_ATTEMPTS, asking: false }

export const registerGuidance = () => {
  useFollow.subscribe((state, previous) => {
    if (state.session !== previous.session)
      absorb(state.session, previous.session)
  })
}

const absorb = (
  session: FollowSession | null,
  previous: FollowSession | null
) => {
  if (session === null || session.steps.length === 0) return forget(previous)
  if (session.since !== previous?.since) memory.attempts = NO_ATTEMPTS
  const now = Date.now()
  const navigation = navigationOf(session, session.progress)
  const { last } = session.progress
  const guide =
    memory.voice === null || session.line !== previous?.line
      ? { voice: guideVoice(navigation), cue: null }
      : stepGuide(
          memory.voice,
          navigation,
          useRecorder.getState().live.currentKmh / 3.6
        )
  memory.voice = guide.voice
  memory.attempts = settled(memory.attempts, navigation.phase, now)
  useGuidance.setState({
    navigation,
    arrivesAt:
      last === null || navigation.remainingS === null
        ? null
        : last.t + navigation.remainingS * 1000,
    ...(navigation.phase !== 'offRoute' && { recalculation: 'idle' }),
  })
  const live =
    last !== null &&
    now - last.t < LATE_MS &&
    useRecorder.getState().phase !== 'paused'
  if (!live) return
  if (guide.cue !== null) {
    const speak =
      guide.cue.type === 'maneuver' && guide.cue.stage !== 'now'
        ? say
        : interrupt
    speak(cueText(guide.cue, distanceInWords, strings.guidance))
  }
  if (hasBackend && isDue(memory.attempts, navigation.phase, now))
    void recalculate(session, navigation).catch(() => undefined)
}

const forget = (previous: FollowSession | null) => {
  memory.voice = null
  if (previous === null || previous.steps.length === 0) return
  useGuidance.setState(NO_GUIDANCE)
  hush()
}

const recalculate = async (
  session: FollowSession,
  navigation: NavigationState
) => {
  const request = detourRequest(session, language)
  if (memory.asking || request === null) return
  memory.asking = true
  useGuidance.setState({ recalculation: 'asking' })
  const answer = await inTime(
    api.routing.plan.request({ payload: request.input })
  ).then(
    (planned) => ({ planned, failure: null }),
    (error: unknown) => ({ planned: null, failure: failureOf(error) })
  )
  memory.asking = false
  if (useFollow.getState().session?.since !== session.since) return
  const first = memory.attempts.tries === 0
  memory.attempts = afterAttempt(
    memory.attempts,
    Date.now(),
    answer.failure?.waitMs
  )
  if (answer.failure !== null) {
    if (useFollow.getState().session?.progress.phase !== 'offRoute') return
    useGuidance.setState({ recalculation: answer.failure.reason })
    if (first && navigation.back !== null)
      say(
        `${strings.guidance.notRecalculated[answer.failure.reason]} ${wayBackText(navigation.back, distanceInWords, strings)}`
      )
    return
  }
  const changed = await reroute(session, (current) => {
    const route = spliceRoute(
      current,
      {
        points: answer.planned.points.map(([lat, lon]) => ({ lat, lon })),
        steps: toRouteSteps(answer.planned),
        durationS: answer.planned.durationS,
      },
      request.rejoinM
    )
    const progress = resumeOn(route.line, current.progress)
    return progress && { ...current, ...route, progress }
  })
  useGuidance.setState({ recalculation: 'idle' })
  if (changed) say(strings.guidance.recalculated)
}

const inTime = <T>(answer: Promise<T>) =>
  Promise.race([
    answer,
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('routing-timeout')), ANSWER_LIMIT_MS)
    }),
  ])

const distanceInWords = (meters: number) =>
  spokenDistance(
    meters,
    locale,
    usePreferences.getState().units,
    strings.guidance.spoken
  )
