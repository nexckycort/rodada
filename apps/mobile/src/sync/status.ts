import { create } from 'zustand'

export type SyncPhase = 'idle' | 'syncing' | 'offline' | 'error'

export const useSyncStatus = create(() => ({
  phase: 'idle' as SyncPhase,
  lastSyncedAt: null as number | null,
}))
