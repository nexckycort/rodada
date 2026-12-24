import { haversineM, simplify } from './geo.ts'
import { intervalCursor } from './intervals.ts'
import type { GpsSample, LatLon, PauseInterval, TrackSegment } from './model.ts'
import { RIDE_TUNING } from './tuning.ts'

export const buildSegments = (
  samples: readonly GpsSample[],
  stopped: readonly PauseInterval[]
) => {
  const stoppedAt = intervalCursor(stopped)
  const segments: TrackSegment[] = []
  const run: LatLon[] = []
  const closeRun = () => {
    if (run.length >= 2) {
      segments.push({
        kind: 'recorded',
        points: simplify(run, RIDE_TUNING.simplifyToleranceM),
      })
    }
    run.length = 0
  }
  samples.forEach((sample, index) => {
    const previous = samples[index - 1]
    if (previous !== undefined && isGap(previous, sample)) {
      closeRun()
      segments.push({
        kind: 'gap',
        points: [
          { lat: previous.lat, lon: previous.lon },
          { lat: sample.lat, lon: sample.lon },
        ],
      })
      run.push(sample)
      return
    }
    const interval = stoppedAt(sample.t)
    const inside =
      interval !== null && sample.t > interval.from && sample.t < interval.to
    if (!inside || run.length === 0) run.push(sample)
  })
  closeRun()
  return segments
}

export const isGap = (a: GpsSample, b: GpsSample) =>
  b.t - a.t > RIDE_TUNING.gapS * 1000 || haversineM(a, b) > RIDE_TUNING.gapM
