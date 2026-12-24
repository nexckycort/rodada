const COUNTDOWN_SECONDS = [0, 10, 20, 30, 40, 50]

const AFTER_SECONDS = [60, 90, 120, 180, 300]

export const CRASH_NOTICES = [...COUNTDOWN_SECONDS, ...AFTER_SECONDS].map(
  (seconds) => ({ id: `crash-alarm-${seconds}`, afterMs: seconds * 1000 })
)

export const CRASH_NOTICE_IDS: readonly string[] = CRASH_NOTICES.map(
  (notice) => notice.id
)
