import type { RoadPreferences } from './engine.ts'

export const UNPAVED = [
  'unpaved',
  'gravel',
  'fine_gravel',
  'dirt',
  'ground',
  'compacted',
  'grass',
  'sand',
]

const CURVES = {
  direct: { distanceInfluence: 30, straight: 1, almostStraight: 1, trunk: 1 },
  curvy: {
    distanceInfluence: 10,
    straight: 0.5,
    almostStraight: 0.75,
    trunk: 0.5,
  },
  veryCurvy: {
    distanceInfluence: 0,
    straight: 0.25,
    almostStraight: 0.5,
    trunk: 0.2,
  },
} as const

const AVOIDED = 0.05
const BIG_ROAD = 'road_class == MOTORWAY || road_class == TRUNK'
const ROUGH_ROAD = [
  'road_class == TRACK',
  ...UNPAVED.map((surface) => `surface == ${surface.toUpperCase()}`),
].join(' || ')

const unless = (condition: string, factor: number) =>
  factor === 1 ? [] : [{ if: condition, multiply_by: String(factor) }]

export const customModel = ({ curves, avoid }: RoadPreferences) => {
  const taste = CURVES[curves]
  return {
    distance_influence: taste.distanceInfluence,
    priority: [
      ...unless('curvature >= 0.98', taste.straight),
      ...unless('curvature >= 0.9 && curvature < 0.98', taste.almostStraight),
      ...unless(BIG_ROAD, avoid.highways ? AVOIDED : taste.trunk),
      ...unless(ROUGH_ROAD, avoid.unpaved ? AVOIDED : 1),
      ...unless('toll == ALL', avoid.tolls ? AVOIDED : 1),
    ],
  }
}
