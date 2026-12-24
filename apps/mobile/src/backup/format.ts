import { Bike, GarageData, RideInput } from '@rodada/contracts'
import { Option, Schema } from 'effect'
import { ROUTE_SOURCES, RouteData } from '../routes/route-row'

const VERSION = 1

const Header = Schema.Struct({
  type: Schema.Literal('rodada-backup'),
  version: Schema.Finite,
  createdAt: Schema.Finite,
})

const Entry = Schema.Union([
  Schema.Struct({
    type: Schema.Literal('bike'),
    bike: Bike,
  }),
  Schema.Struct({
    type: Schema.Literal('garage'),
    id: Schema.String,
    bikeId: Schema.String,
    editedAt: Schema.Finite,
    data: GarageData,
  }),
  Schema.Struct({
    type: Schema.Literal('ride'),
    id: Schema.String,
    ride: RideInput,
  }),
  Schema.Struct({
    type: Schema.Literal('photo'),
    id: Schema.String,
    stopId: Schema.String,
    base64: Schema.String,
  }),
  Schema.Struct({
    type: Schema.Literal('route'),
    id: Schema.String,
    name: Schema.String,
    source: Schema.Literals(ROUTE_SOURCES),
    distanceM: Schema.Finite,
    gainM: Schema.NullOr(Schema.Finite),
    lossM: Schema.NullOr(Schema.Finite),
    createdAt: Schema.Finite,
    data: RouteData,
  }),
])
export type BackupEntry = typeof Entry.Type

const decodeHeader = Schema.decodeUnknownOption(Schema.fromJsonString(Header))
const decodeEntry = Schema.decodeUnknownOption(Schema.fromJsonString(Entry))

export const headerLine = (createdAt: number) =>
  JSON.stringify({ type: 'rodada-backup', version: VERSION, createdAt })

export const entryLine = (entry: BackupEntry) => JSON.stringify(entry)

export const isBackupHeader = (line: string) =>
  Option.match(decodeHeader(line), {
    onNone: () => false,
    onSome: (header) => header.version <= VERSION,
  })

export const readEntry = (line: string): BackupEntry | null =>
  Option.getOrNull(decodeEntry(line))
