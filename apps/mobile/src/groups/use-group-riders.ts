import type { MapRider, MapStop } from '../map/ride-map-props'
import { useGroup } from './group-store'
import type { RosterRow } from './roster'
import { riderStatusText } from './status-text'
import { useRoster } from './use-roster'

const NO_STOPS: readonly MapStop[] = []

export const toMapRiders = (rows: readonly RosterRow[]): readonly MapRider[] =>
  rows.flatMap((row) =>
    row.position
      ? [
          {
            id: row.id,
            name: row.name,
            initials: row.initials,
            detail: riderStatusText(row),
            lat: row.position.lat,
            lon: row.position.lon,
          },
        ]
      : []
  )

export const useGroupRiders = () => toMapRiders(useRoster())

export const useMeetingStops = (): readonly MapStop[] => {
  const position = useGroup(
    (state) => state.membership?.meetingPoint?.position ?? null
  )
  return position
    ? [{ id: 'meeting-point', ...position, kind: 'meetup' }]
    : NO_STOPS
}
