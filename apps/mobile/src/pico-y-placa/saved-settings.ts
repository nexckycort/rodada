import { Option, Schema } from 'effect'

const Settings = Schema.Struct({
  cities: Schema.Array(Schema.String),
  groups: Schema.Record(Schema.String, Schema.String),
  evening: Schema.Boolean,
  morning: Schema.Boolean,
})

export type PicoYPlacaSettings = typeof Settings.Type

const CityPerBike = Schema.Record(
  Schema.String,
  Schema.Struct({ city: Schema.String, digit: Schema.Finite })
)

export const DEFAULT_SETTINGS: PicoYPlacaSettings = {
  cities: [],
  groups: {},
  evening: true,
  morning: false,
}

const decodeSettings = Schema.decodeUnknownOption(
  Schema.fromJsonString(Settings)
)

const decodeCityPerBike = Schema.decodeUnknownOption(
  Schema.fromJsonString(CityPerBike)
)

export const parseSettings = (text: string): PicoYPlacaSettings =>
  Option.getOrElse(decodeSettings(text), () => ({
    ...DEFAULT_SETTINGS,
    cities: [
      ...new Set(
        Object.values(
          Option.getOrElse(decodeCityPerBike(text), () => ({}))
        ).map((saved) => saved.city)
      ),
    ],
  }))
