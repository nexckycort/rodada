import { EncodingType, File, FileMode } from 'expo-file-system'
import { shapeFromData } from '../routes/route-row'
import { hasPhoto } from '../storage/backup'
import { restoreRoute } from '../storage/planned-routes'
import {
  importBike,
  importGarageEntry,
  importPhoto,
  importRide,
} from '../storage/pull'
import { type BackupEntry, isBackupHeader, readEntry } from './format'
import { lineReader } from './lines'

const CHUNK_BYTES = 512 * 1024

export type Restored = Record<BackupEntry['type'], number>

const NOTHING: Restored = { bike: 0, garage: 0, ride: 0, photo: 0, route: 0 }

export class NotABackupError extends Error {
  constructor() {
    super('not-a-backup')
    this.name = 'NotABackupError'
  }
}

export const pickBackup = async () => {
  const picked = await File.pickFileAsync()
  return picked.canceled ? null : picked.result
}

export const importBackup = async (file: File): Promise<Restored> => {
  const handle = file.open(FileMode.ReadOnly)
  const reader = lineReader()
  const state = { headerSeen: false, restored: NOTHING }
  const readLine = async (line: string) => {
    if (!state.headerSeen) {
      if (!isBackupHeader(line)) throw new NotABackupError()
      state.headerSeen = true
      return
    }
    const entry = readEntry(line)
    if (entry === null || !(await restoreEntry(entry))) return
    state.restored = {
      ...state.restored,
      [entry.type]: state.restored[entry.type] + 1,
    }
  }
  const readLines = (lines: readonly string[]) =>
    lines.reduce(
      (previous, line) => previous.then(() => readLine(line)),
      Promise.resolve()
    )
  const readRest = async (): Promise<void> => {
    const chunk = await handle.readBytes(CHUNK_BYTES)
    if (chunk.length === 0) return readLines(reader.end())
    await readLines(reader.push(chunk))
    return readRest()
  }
  await readRest().finally(() => handle.close())
  if (!state.headerSeen) throw new NotABackupError()
  return state.restored
}

const restoreEntry = async (entry: BackupEntry) => {
  if (entry.type === 'bike')
    return importBike(entry.bike, entry.bike.updatedAt, 'backup')
  if (entry.type === 'garage') return importGarageEntry(entry, 'backup')
  if (entry.type === 'ride')
    return importRide({ id: entry.id, ...entry.ride }, 'backup')
  if (entry.type === 'route')
    return restoreRoute({ ...entry, ...shapeFromData(entry.data) })
  if (await hasPhoto(entry.id)) return false
  await importPhoto(
    entry,
    async (file) => {
      await file.write(entry.base64, { encoding: EncodingType.Base64 })
    },
    null
  )
  return true
}
