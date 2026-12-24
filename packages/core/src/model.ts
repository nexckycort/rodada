export type GpsSample = {
  readonly t: number
  readonly lat: number
  readonly lon: number
  readonly alt: number | null
  readonly accuracy: number | null
  readonly speed: number | null
  readonly heading: number | null
}

export type LatLon = { readonly lat: number; readonly lon: number }

export type RecorderPhase = 'moving' | 'autoPaused' | 'paused'

export type RideStats = {
  readonly distanceM: number
  readonly elapsedS: number
  readonly movingS: number
  readonly stoppedS: number
  readonly avgMovingKmh: number
  readonly avgTotalKmh: number
  readonly maxKmh: number
  readonly elevationGainM: number
  readonly elevationLossM: number
  readonly minAltM: number | null
  readonly maxAltM: number | null
  readonly stopCount: number
}

export type DetectedStop = {
  readonly startedAt: number
  readonly endedAt: number
  readonly durationS: number
  readonly lat: number
  readonly lon: number
}

export const STOP_KINDS = [
  'fuel',
  'food',
  'meetup',
  'photo',
  'viewpoint',
  'toll',
  'breakdown',
  'other',
] as const

export type StopKind = (typeof STOP_KINDS)[number]

export type Money = { readonly amount: number; readonly currency: string }

export type FuelUnit = 'liter' | 'gallon'

export type FuelFill = {
  readonly liters: number
  readonly total: Money | null
}

export type StopPhoto = {
  readonly id: string
  readonly uri: string
  readonly remoteUrl: string | null
}

export type Stop = DetectedStop & {
  readonly id: string
  readonly kind: StopKind | null
  readonly placeName: string | null
  readonly note: string | null
  readonly expense: Money | null
  readonly fuel: FuelFill | null
  readonly photos: readonly StopPhoto[]
}

export type TrackSegment = {
  readonly points: readonly LatLon[]
  readonly kind: 'recorded' | 'gap'
}

export type ElevationPoint = {
  readonly distanceM: number
  readonly altM: number
}

export type RideAnalysis = {
  readonly stats: RideStats
  readonly stops: readonly DetectedStop[]
  readonly segments: readonly TrackSegment[]
  readonly elevation: readonly ElevationPoint[]
  readonly bounds: {
    readonly minLat: number
    readonly minLon: number
    readonly maxLat: number
    readonly maxLon: number
  } | null
}

export type LeanAnalysis = {
  readonly measuredS: number
  readonly maxLeftDeg: number
  readonly maxRightDeg: number
  readonly buckets: readonly {
    readonly fromDeg: number
    readonly toDeg: number | null
    readonly leftS: number
    readonly rightS: number
  }[]
}

export type Bike = {
  readonly id: string
  readonly name: string
  readonly brand: string | null
  readonly model: string | null
  readonly cc: number | null
  readonly odometerKm: number
  readonly kmPerLiter: number | null
  readonly fuelPricePerLiter: Money | null
  readonly fuelUnit: FuelUnit
  readonly plate: string | null
  readonly year: number | null
  readonly tankLiters: number | null
}

export type FuelEstimate = {
  readonly liters: number
  readonly cost: Money | null
}

export type PauseInterval = { readonly from: number; readonly to: number }

export type LiveStats = {
  readonly distanceM: number
  readonly elapsedS: number
  readonly movingS: number
  readonly currentKmh: number
  readonly maxKmh: number
  readonly avgMovingKmh: number
}
