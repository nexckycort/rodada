import type {
  GpsSample,
  LatLon,
  PauseInterval,
  RideAnalysis,
  RideStats,
  Stop,
} from '@rodada/core'
import { analyze, reanalyzeInTxn } from './analysis'
import { getDb, withWriteTxn } from './db'
import { deletePhoto } from './files'
import { findRide, loadPauses, loadSamples, loadStops } from './queries'
import {
  cropFromRow,
  previewFromJson,
  type RideRow,
  statsFromJson,
} from './rows'
import { insideCrop } from './stop-matching'
import { rangeStart, type TotalsRange } from './totals-range'

export type RideSummary = {
  readonly id: string
  readonly title: string | null
  readonly startedAt: number
  readonly endedAt: number | null
  readonly stats: RideStats | null
  readonly bikeId: string | null
  readonly previewTrack: readonly LatLon[]
}

export type RideDetail = {
  readonly id: string
  readonly title: string | null
  readonly bikeId: string | null
  readonly startedAt: number
  readonly endedAt: number | null
  readonly status: 'recording' | 'finished'
  readonly crop: PauseInterval | null
  readonly samples: readonly GpsSample[]
  readonly pauses: readonly PauseInterval[]
  readonly analysis: RideAnalysis
  readonly stops: readonly Stop[]
  readonly allStops: readonly Stop[]
  readonly updatedAt: number
}

export const listRides = async (): Promise<RideSummary[]> =>
  (
    await (
      await getDb()
    ).getAllAsync<RideRow>(
      "SELECT * FROM rides WHERE status = 'finished' AND deleted_at IS NULL ORDER BY started_at DESC"
    )
  ).map((row) => ({
    id: row.id,
    title: row.title,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    stats: statsFromJson(row.stats_json),
    bikeId: row.bike_id,
    previewTrack: previewFromJson(row.preview_json),
  }))

export const getRide = async (id: string): Promise<RideDetail | null> => {
  const db = await getDb()
  const row = await findRide(db, id)
  if (!row) return null
  const crop = cropFromRow(row)
  const [samples, pauses, stops] = await Promise.all([
    loadSamples(db, id),
    loadPauses(db, id, row.ended_at ?? Date.now()),
    loadStops(db, id),
  ])
  const visibleStops = stops.filter((stop) => insideCrop(stop, crop))
  const analysis = analyze(samples, pauses, crop)
  return {
    id: row.id,
    title: row.title,
    bikeId: row.bike_id,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    status: row.status,
    crop,
    samples,
    pauses,
    analysis: {
      ...analysis,
      stats: { ...analysis.stats, stopCount: visibleStops.length },
    },
    stops: visibleStops,
    allStops: stops,
    updatedAt: row.updated_at,
  }
}

export const renameRide = async (id: string, title: string) => {
  const trimmed = title.trim()
  await withWriteTxn((txn) =>
    txn.runAsync(
      'UPDATE rides SET title = ?, updated_at = ? WHERE id = ?',
      trimmed === '' ? null : trimmed,
      Date.now(),
      id
    )
  )
}

export const setRideCrop = async (id: string, crop: PauseInterval | null) => {
  await withWriteTxn(async (txn) => {
    await txn.runAsync(
      'UPDATE rides SET crop_from = ?, crop_to = ?, updated_at = ? WHERE id = ?',
      crop?.from ?? null,
      crop?.to ?? null,
      Date.now(),
      id
    )
    await reanalyzeInTxn(txn, id)
  })
}

export const deleteRide = async (id: string) => {
  const db = await getDb()
  const photos = await db.getAllAsync<{ uri: string }>(
    'SELECT p.uri FROM stop_photos p JOIN ride_stops s ON s.id = p.stop_id WHERE s.ride_id = ?',
    id
  )
  const now = Date.now()
  await withWriteTxn(async (txn) => {
    await txn.runAsync(
      'DELETE FROM stop_photos WHERE stop_id IN (SELECT id FROM ride_stops WHERE ride_id = ?)',
      id
    )
    await txn.runAsync('DELETE FROM ride_stops WHERE ride_id = ?', id)
    await txn.runAsync('DELETE FROM ride_pauses WHERE ride_id = ?', id)
    await txn.runAsync('DELETE FROM ride_samples WHERE ride_id = ?', id)
    await txn.runAsync(
      'UPDATE rides SET deleted_at = ?, updated_at = ?, stats_json = NULL, preview_json = NULL WHERE id = ?',
      now,
      now,
      id
    )
  })
  photos.forEach((photo) => deletePhoto(photo.uri))
}

export const getTotals = async (range: TotalsRange) => {
  const row = await (
    await getDb()
  ).getFirstAsync<{ rides: number; distance_m: number; moving_s: number }>(
    `SELECT COUNT(*) AS rides,
       COALESCE(SUM(json_extract(stats_json, '$.distanceM')), 0) AS distance_m,
       COALESCE(SUM(json_extract(stats_json, '$.movingS')), 0) AS moving_s
     FROM rides WHERE status = 'finished' AND deleted_at IS NULL AND started_at >= ?`,
    rangeStart(range, new Date())
  )
  return {
    rides: row?.rides ?? 0,
    distanceM: row?.distance_m ?? 0,
    movingS: row?.moving_s ?? 0,
  }
}
