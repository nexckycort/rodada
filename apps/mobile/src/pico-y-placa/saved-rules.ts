import { PicoYPlacaRules } from '@rodada/contracts'
import { Option, Schema } from 'effect'

const decodeRules = Schema.decodeUnknownOption(
  Schema.fromJsonString(PicoYPlacaRules)
)

export const newestRules = (
  bundled: PicoYPlacaRules,
  saved: string | null
): PicoYPlacaRules =>
  Option.match(saved === null ? Option.none() : decodeRules(saved), {
    onNone: () => bundled,
    onSome: (rules) => (rules.version > bundled.version ? rules : bundled),
  })
