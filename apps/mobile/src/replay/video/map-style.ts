import { Schema } from 'effect'

const Style = Schema.Record(Schema.String, Schema.Unknown)

const Layers = Schema.Array(Schema.Record(Schema.String, Schema.Unknown))

const readStyle = Schema.decodeUnknownSync(Schema.fromJsonString(Style))

const readLayers = Schema.decodeUnknownSync(Layers)

export const withoutLabels = (json: string) => {
  const style = readStyle(json)
  return JSON.stringify({
    ...style,
    layers: readLayers(style.layers).filter((layer) => layer.type !== 'symbol'),
  })
}
