import { useEffect } from 'react'
import { AppState } from 'react-native'
import { refreshRules } from './rules-store'

const EVERY_MS = 6 * 3_600_000

export function RulesBridge() {
  useEffect(() => {
    const checked = { at: 0 }
    const check = async () => {
      if (Date.now() - checked.at < EVERY_MS) return
      await refreshRules()
      checked.at = Date.now()
    }
    const checkQuietly = () => void check().catch(() => undefined)
    checkQuietly()
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') checkQuietly()
    })
    return () => appState.remove()
  }, [])
  return null
}
