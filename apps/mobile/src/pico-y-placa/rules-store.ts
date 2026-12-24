import type { PicoYPlacaRules } from '@rodada/contracts'
import { PICO_Y_PLACA_RULES } from '@rodada/core'
import { File, Paths } from 'expo-file-system'
import { create } from 'zustand'
import { api } from '../lib/api'
import { newestRules } from './saved-rules'

const rulesFile = () => new File(Paths.document, 'pico-y-placa-rules.json')

const savedRules = () => {
  const file = rulesFile()
  return newestRules(PICO_Y_PLACA_RULES, file.exists ? file.textSync() : null)
}

export const usePicoYPlacaRules = create<{ rules: PicoYPlacaRules }>(() => ({
  rules: savedRules(),
}))

export const refreshRules = async () => {
  const rules = await api.picoYPlaca.rules.request()
  if (rules.version <= usePicoYPlacaRules.getState().rules.version) return
  usePicoYPlacaRules.setState({ rules })
  await rulesFile().write(JSON.stringify(rules))
}
