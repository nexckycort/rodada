import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { getKv, setKv } from '../storage/db'

const TAG = 'rodada-recording'
const PREFERENCE_KEY = 'recording.keepScreenOn'

export const setKeepScreenOn = (enabled: boolean) =>
  enabled ? activateKeepAwakeAsync(TAG) : deactivateKeepAwake(TAG)

export const keepScreenOnPreference = async () =>
  (await getKv(PREFERENCE_KEY)) === '1'

export const saveKeepScreenOnPreference = (enabled: boolean) =>
  setKv(PREFERENCE_KEY, enabled ? '1' : null)
