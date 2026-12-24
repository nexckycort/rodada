export type LocalText = { readonly es: string; readonly en: string }

export type ClockRange = { readonly from: string; readonly to: string }

export type RuleSource = {
  readonly id: string
  readonly title: string
  readonly norm: string | null
  readonly url: string
}

export type DigitWeek = readonly (readonly number[])[]

export type DigitPeriod = {
  readonly from: string
  readonly until: string
  readonly week: DigitWeek
  readonly hours: readonly ClockRange[]
  readonly group: string | null
  readonly area: LocalText | null
}

export type RuleException = {
  readonly from: string
  readonly until: string
  readonly effect: 'free' | 'unconfirmed' | 'unknown'
  readonly text: LocalText
  readonly sourceId: string
}

export type MotorcycleBan = {
  readonly from: string
  readonly until: string
  readonly text: LocalText
  readonly sourceId: string
}

export type CityNotice = {
  readonly kind: 'night' | 'zone' | 'passenger' | 'unknown'
  readonly from: string
  readonly until: string
  readonly days: readonly number[]
  readonly onHolidays: boolean
  readonly text: LocalText
  readonly sourceId: string
}

export type PlateGroup = { readonly id: string; readonly name: LocalText }

export type PicoYPlacaCity = {
  readonly id: string
  readonly name: string
  readonly department: string
  readonly mode: 'digits' | 'exempt' | 'other' | 'unknown'
  readonly plateDigit: 'first' | 'last' | 'unknown' | null
  readonly holidays: 'free' | 'applies' | 'unconfirmed' | 'unknown'
  readonly confirmedFrom: string
  readonly confirmedUntil: string
  readonly untilKind: 'norm' | 'review' | 'unknown'
  readonly consultedOn: string
  readonly groups: readonly PlateGroup[]
  readonly periods: readonly DigitPeriod[]
  readonly exceptions: readonly RuleException[]
  readonly bans: readonly MotorcycleBan[]
  readonly notices: readonly CityNotice[]
  readonly applies: LocalText
  readonly exempt: LocalText | null
  readonly sources: readonly RuleSource[]
}

export type PicoYPlacaRules = {
  readonly version: number
  readonly updatedOn: string
  readonly cities: readonly PicoYPlacaCity[]
}
