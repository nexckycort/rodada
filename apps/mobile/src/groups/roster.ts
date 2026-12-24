import type { RideGroupMember } from '@rodada/contracts'
import {
  haversineM,
  type LatLon,
  riderStatus,
  type RiderStatus,
} from '@rodada/core'
import { type Bounds, boundsOf } from '../map/geo'

export type RosterRow = {
  readonly id: string
  readonly name: string
  readonly initials: string
  readonly organizer: boolean
  readonly status: RiderStatus
  readonly seenS: number
  readonly position: LatLon | null
  readonly distanceM: number | null
}

export const rosterRows = (
  members: readonly RideGroupMember[],
  me: string,
  own: LatLon | null,
  elapsedS: number
): readonly RosterRow[] =>
  members
    .filter((member) => member.id !== me)
    .map(({ id, name, organizer, position }) => ({
      id,
      name,
      initials: initialsOf(name),
      organizer,
      status: riderStatus(position, elapsedS),
      seenS: (position?.ageS ?? 0) + elapsedS,
      position,
      distanceM: own && position ? haversineM(own, position) : null,
    }))
    .sort(
      (a, b) =>
        Number(a.position === null) - Number(b.position === null) ||
        (a.distanceM ?? 0) - (b.distanceM ?? 0)
    )

export const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase()

const MIN_SPAN = 0.01

export const groupBounds = (points: readonly LatLon[]): Bounds | null => {
  const bounds = boundsOf(points)
  if (bounds === null) return null
  const padLat = Math.max(0, MIN_SPAN - (bounds.maxLat - bounds.minLat)) / 2
  const padLon = Math.max(0, MIN_SPAN - (bounds.maxLon - bounds.minLon)) / 2
  return {
    minLat: bounds.minLat - padLat,
    maxLat: bounds.maxLat + padLat,
    minLon: bounds.minLon - padLon,
    maxLon: bounds.maxLon + padLon,
  }
}
