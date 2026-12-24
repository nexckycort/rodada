import type { Replay, Stop } from '@rodada/core'
import { useMutation } from '@tanstack/react-query'
import * as Sharing from 'expo-sharing'
import { useEffect, useRef, useState } from 'react'
import { videoEncoder } from '../../modules/video-encoder'
import {
  formatNumber,
  speedUnit,
  speedValue,
  type UnitSystem,
} from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { formatRideDate, rideTitle } from '../rides/ride-title'
import { useFormat } from '../settings/use-format'
import { fileName } from '../share/file-name'
import type { RideDetail } from '../storage/rides'
import { finalStats } from './final-stats'
import { stopDetail, stopName } from './stop-text'
import {
  makeVideo,
  VideoCancelledError,
  type VideoProgress,
} from './video/make-video'
import type { VideoScene } from './video/scene'
import { plainText } from './video/text'

const START: VideoProgress = { stage: 'preparing', share: 0 }

export const useVideo = (
  ride: RideDetail,
  replay: Replay,
  stops: readonly Stop[]
) => {
  const format = useFormat()
  const [progress, setProgress] = useState(START)
  const running = useRef<AbortController | null>(null)
  useEffect(() => () => running.current?.abort(), [])
  const title = rideTitle(ride)
  const video = useMutation({
    mutationFn: () => {
      const controller = new AbortController()
      running.current = controller
      setProgress(START)
      return makeVideo(
        sceneOf(ride, replay, stops, format),
        fileName(title),
        controller.signal,
        setProgress
      )
    },
  })
  return {
    make: () => video.mutate(),
    cancel: () => running.current?.abort(),
    progress,
    working: video.isPending,
    finished: video.data ?? null,
    error: video.error instanceof VideoCancelledError ? null : video.error,
  }
}

export const useVideoFile = (uri: string, title: string) => {
  const share = useMutation({
    mutationFn: () =>
      Sharing.shareAsync(uri, {
        mimeType: 'video/mp4',
        dialogTitle: title,
        UTI: 'public.mpeg-4',
      }),
  })
  const gallery = useMutation({
    mutationFn: () =>
      videoEncoder.saveToGallery(uri, `${fileName(title)}-${Date.now()}.mp4`),
  })
  return { share, gallery }
}

export const canSaveToGallery = videoEncoder.canSaveToGallery

const sceneOf = (
  ride: RideDetail,
  replay: Replay,
  stops: readonly Stop[],
  format: ReturnType<typeof useFormat>
): VideoScene => ({
  replay,
  title: plainText(rideTitle(ride)) || strings.rides.summary.untitled,
  date: plainText(formatRideDate(ride.startedAt)),
  stops: stops.map((stop) => ({
    id: stop.id,
    lat: stop.lat,
    lon: stop.lon,
    name: plainText(stopName(stop)),
    detail: plainText(stopDetail(stop)),
    photoUri: stop.photos[0]?.uri ?? null,
  })),
  stats: finalStats(ride.analysis.stats, format),
  words: {
    brand: strings.appName,
    madeWith: strings.rides.share.madeWith,
    attribution: strings.common.map.attribution,
    gap: strings.replay.gap,
    distance: strings.rides.summary.distance,
    altitude: strings.replay.altitude,
    speedUnit: speedUnit(format.units),
  },
  format: {
    speed: wholeSpeed(format.units),
    distance: format.distance,
    altitude: format.altitude,
  },
})

const wholeSpeed = (units: UnitSystem) => (kmh: number) =>
  formatNumber(speedValue(kmh, units), locale)
