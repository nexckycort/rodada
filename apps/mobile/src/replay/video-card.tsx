import type { Replay, Stop } from '@rodada/core'
import { Alert, Text, View } from 'react-native'
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button'
import { Card, CardTitle } from '../components/ui/card'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { rideTitle } from '../rides/ride-title'
import type { RideDetail } from '../storage/rides'
import { createStyles } from '../theme/use-theme'
import { usePlayback } from './use-playback'
import { canSaveToGallery, useVideo, useVideoFile } from './use-video'
import {
  type FinishedVideo,
  RecordingInProgressError,
  type VideoProgress,
} from './video/make-video'

export function VideoCard({
  ride,
  replay,
  stops,
}: {
  ride: RideDetail
  replay: Replay
  stops: readonly Stop[]
}) {
  const { pause } = usePlayback()
  const { make, cancel, progress, working, finished, error } = useVideo(
    ride,
    replay,
    stops
  )
  const start = () => {
    pause()
    make()
  }
  return (
    <Card>
      {working ? (
        <Working progress={progress} onCancel={cancel} />
      ) : finished ? (
        <Finished video={finished} title={rideTitle(ride)} onAgain={start} />
      ) : (
        <Offer
          seconds={Math.round(replay.durationS)}
          error={error}
          onStart={start}
        />
      )}
    </Card>
  )
}

function Offer({
  seconds,
  error,
  onStart,
}: {
  seconds: number
  error: Error | null
  onStart: () => void
}) {
  const styles = useStyles()
  const recording = useRecorder((state) => state.status !== 'idle')
  return (
    <>
      <CardTitle>{strings.replay.video.title}</CardTitle>
      <Text style={styles.body}>
        {recording
          ? strings.replay.video.recording
          : strings.replay.video.hint(seconds)}
      </Text>
      {error && !recording ? (
        <Text accessibilityLiveRegion='polite' style={styles.error}>
          {error instanceof RecordingInProgressError
            ? strings.replay.video.recording
            : strings.replay.video.error}
        </Text>
      ) : null}
      <Button size='lg' disabled={recording} onPress={onStart}>
        <ButtonIcon name={{ ios: 'film', android: 'movie', web: 'movie' }} />
        <ButtonText>{strings.replay.video.save}</ButtonText>
      </Button>
    </>
  )
}

const PREPARING_SHARE = 0.25

const totalShare = (progress: VideoProgress) =>
  progress.stage === 'preparing'
    ? progress.share * PREPARING_SHARE
    : PREPARING_SHARE + progress.share * (1 - PREPARING_SHARE)

function Working({
  progress,
  onCancel,
}: {
  progress: VideoProgress
  onCancel: () => void
}) {
  const styles = useStyles()
  const percent = Math.round(totalShare(progress) * 100)
  return (
    <>
      <CardTitle>{strings.replay.video[progress.stage]}</CardTitle>
      <View
        accessible
        accessibilityRole='progressbar'
        accessibilityLabel={strings.replay.video[progress.stage]}
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        style={styles.progress}
      >
        <View style={styles.track}>
          <View
            style={[styles.fill, { transform: [{ scaleX: percent / 100 }] }]}
          />
        </View>
        <Text style={styles.percent}>
          {strings.replay.video.progress(percent)}
        </Text>
      </View>
      <Text style={styles.body}>{strings.replay.video.keepOpen}</Text>
      <Button variant='outline' onPress={onCancel}>
        <ButtonText>{strings.replay.video.cancel}</ButtonText>
      </Button>
    </>
  )
}

function Finished({
  video,
  title,
  onAgain,
}: {
  video: FinishedVideo
  title: string
  onAgain: () => void
}) {
  const styles = useStyles()
  const { share, gallery } = useVideoFile(video.uri, title)
  return (
    <>
      <Text accessibilityLiveRegion='polite' style={styles.ready}>
        {video.hasMap
          ? strings.replay.video.ready
          : strings.replay.video.readyNoMap}
      </Text>
      <Button
        size='lg'
        disabled={share.isPending}
        onPress={() =>
          share.mutate(undefined, {
            onError: () => Alert.alert(strings.rides.share.error),
          })
        }
      >
        <ButtonIcon
          name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
        />
        <ButtonText>{strings.replay.video.share}</ButtonText>
      </Button>
      {canSaveToGallery ? (
        <Button
          size='lg'
          variant='secondary'
          disabled={gallery.isPending || gallery.isSuccess}
          onPress={() =>
            gallery.mutate(undefined, {
              onError: () => Alert.alert(strings.replay.video.galleryError),
            })
          }
        >
          {gallery.isPending ? (
            <ButtonSpinner />
          ) : (
            <ButtonIcon
              name={{ ios: 'photo', android: 'download', web: 'download' }}
            />
          )}
          <ButtonText>
            {gallery.isSuccess
              ? strings.replay.video.inGallery
              : strings.replay.video.gallery}
          </ButtonText>
        </Button>
      ) : null}
      <Button variant='ghost' onPress={onAgain}>
        <ButtonText>{strings.replay.video.again}</ButtonText>
      </Button>
    </>
  )
}

const useStyles = createStyles((colors) => ({
  body: { ...font.body, color: colors.mutedForeground },
  error: { ...font.label, color: colors.destructive },
  ready: { ...font.heading, color: colors.foreground },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  track: {
    flex: 1,
    height: 8,
    overflow: 'hidden',
    borderRadius: radius.full,
    backgroundColor: colors.border,
  },
  fill: {
    height: 8,
    transformOrigin: 'left',
    backgroundColor: colors.primary,
  },
  percent: {
    ...font.label,
    fontVariant: ['tabular-nums'],
    color: colors.foreground,
  },
}))
