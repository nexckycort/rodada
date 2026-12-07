import * as SQLite from 'expo-sqlite'
import { MIGRATIONS } from './migrations'
import { createSerialQueue } from './serial-queue'

const DATABASE_NAME = 'rodada.db'

const opening: { current: Promise<SQLite.SQLiteDatabase> | null } = {
  current: null,
}

export const getDb = () => {
  if (opening.current) return opening.current
  opening.current = openDb().catch((error: unknown) => {
    opening.current = null
    throw error
  })
  return opening.current
}

const BUSY_TIMEOUT = 'PRAGMA busy_timeout = 5000'

const writes = createSerialQueue()

export const withWriteTxn = <T>(
  task: (txn: SQLite.SQLiteDatabase) => Promise<T>
) =>
  writes(async () => {
    const db = await getDb()
    const committed: { value: () => T } = {
      value: () => {
        throw new Error('Write transaction did not run')
      },
    }
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.execAsync(BUSY_TIMEOUT)
      const value = await task(txn)
      committed.value = () => value
    })
    return committed.value()
  })

const openDb = async () => {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME)
  await db.execAsync(
    `PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; ${BUSY_TIMEOUT};`
  )
  await migrate(db)
  return db
}

const migrate = async (db: SQLite.SQLiteDatabase) => {
  const current =
    (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))
      ?.user_version ?? 0
  await MIGRATIONS.slice(current).reduce(
    (previous, sql, index) =>
      previous.then(() =>
        db.withExclusiveTransactionAsync(async (txn) => {
          await txn.execAsync(BUSY_TIMEOUT)
          await txn.execAsync(sql)
          await txn.execAsync(`PRAGMA user_version = ${current + index + 1}`)
        })
      ),
    Promise.resolve()
  )
}

export const getKv = async (key: string) =>
  (
    await (
      await getDb()
    ).getFirstAsync<{ value: string }>(
      'SELECT value FROM app_kv WHERE key = ?',
      key
    )
  )?.value ?? null

export const setKv = (key: string, value: string | null) =>
  withWriteTxn(async (txn) => {
    if (value === null) {
      await txn.runAsync('DELETE FROM app_kv WHERE key = ?', key)
      return
    }
    await txn.runAsync(
      'INSERT INTO app_kv (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
      key,
      value
    )
  })

export const ACTIVE_RIDE_KEY = 'recording.activeRideId'
