export const odometerDeltaKm = (
  ride: {
    readonly status: 'recording' | 'finished'
    readonly odometerAppliedKm: number | null
    readonly deletedAt: number | null
  },
  distanceM: number
) =>
  ride.status === 'finished' &&
  ride.odometerAppliedKm === null &&
  ride.deletedAt === null
    ? Math.max(0, distanceM / 1000)
    : 0
