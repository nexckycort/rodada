import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { literalsWithFallback } from '../../schema.ts'
import { IsoDay } from '../garage/contract.ts'

const LocalText = Schema.Struct({ es: Schema.String, en: Schema.String })

const Clock = Schema.String.check(
  Schema.isPattern(/^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/)
)

const LocalMinute = Schema.String.check(
  Schema.isPattern(/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/)
)

const Weekday = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 6 }))

const Digit = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 9 }))

const DigitWeek = Schema.Array(Schema.Array(Digit)).check(
  Schema.isMinLength(7),
  Schema.isMaxLength(7)
)

const DigitPeriod = Schema.Struct({
  from: IsoDay,
  until: IsoDay,
  week: DigitWeek,
  hours: Schema.Array(Schema.Struct({ from: Clock, to: Clock })),
  group: Schema.NullOr(Schema.String),
  area: Schema.NullOr(LocalText),
})

export const PicoYPlacaCity = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  department: Schema.String,
  mode: literalsWithFallback(['digits', 'exempt', 'other'], 'unknown'),
  plateDigit: Schema.NullOr(literalsWithFallback(['first', 'last'], 'unknown')),
  holidays: literalsWithFallback(['free', 'applies', 'unconfirmed'], 'unknown'),
  confirmedFrom: IsoDay,
  confirmedUntil: IsoDay,
  untilKind: literalsWithFallback(['norm', 'review'], 'unknown'),
  consultedOn: IsoDay,
  groups: Schema.Array(Schema.Struct({ id: Schema.String, name: LocalText })),
  periods: Schema.Array(DigitPeriod),
  exceptions: Schema.Array(
    Schema.Struct({
      from: IsoDay,
      until: IsoDay,
      effect: literalsWithFallback(['free', 'unconfirmed'], 'unknown'),
      text: LocalText,
      sourceId: Schema.String,
    })
  ),
  bans: Schema.Array(
    Schema.Struct({
      from: LocalMinute,
      until: LocalMinute,
      text: LocalText,
      sourceId: Schema.String,
    })
  ),
  notices: Schema.Array(
    Schema.Struct({
      kind: literalsWithFallback(['night', 'zone', 'passenger'], 'unknown'),
      from: IsoDay,
      until: IsoDay,
      days: Schema.Array(Weekday),
      onHolidays: Schema.Boolean,
      text: LocalText,
      sourceId: Schema.String,
    })
  ),
  applies: LocalText,
  exempt: Schema.NullOr(LocalText),
  sources: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      title: Schema.String,
      norm: Schema.NullOr(Schema.String),
      url: Schema.String.check(Schema.isPattern(/^https:\/\//)),
    })
  ),
})
export type PicoYPlacaCity = typeof PicoYPlacaCity.Type

export const PicoYPlacaRules = Schema.Struct({
  version: Schema.Int,
  updatedOn: IsoDay,
  cities: Schema.Array(PicoYPlacaCity),
})
export type PicoYPlacaRules = typeof PicoYPlacaRules.Type

export const PicoYPlacaApi = HttpApiGroup.make('picoYPlaca').add(
  HttpApiEndpoint.get('rules', '/api/pico-y-placa', {
    success: PicoYPlacaRules,
  })
)
