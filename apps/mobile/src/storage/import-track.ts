import type { GpxTrack } from '@rodada/core'
import { randomUUID } from 'expo-crypto'
import { reanalyzeInTxn } from './analysis'
import { withWriteTxn } from './db'
import { insertSamples } from './queries'

const ALREADY_ON_THE_ODOMETER = 0

export const importTrack = (track: GpxTrack) =>
  withWriteTxn(async (txn) => {
    const startedAt = track.samples[0]?.t
    const endedAt = track.samples.at(-1)?.t
    if (startedAt === undefined || endedAt === undefined) return false
    const overlapping = await txn.getFirstAsync(
      `SELECT 1 FROM rides WHERE deleted_at IS NULL AND started_at <= ? AND COALESCE(ended_at, started_at) >= ? LIMIT 1`,
      endedAt,
      startedAt
    )
    if (overlapping) return false
    const id = randomUUID()
    await txn.runAsync(
      `INSERT INTO rides (id, title, status, started_at, ended_at, updated_at, odometer_applied_km)
       VALUES (?, ?, 'finished', ?, ?, ?, ?)`,
      id,
      track.name,
      startedAt,
      endedAt,
      Date.now(),
      ALREADY_ON_THE_ODOMETER
    )
    await insertSamples(txn, id, track.samples)
    await reanalyzeInTxn(txn, id)
    return true
  })
