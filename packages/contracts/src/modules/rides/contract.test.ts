import { describe, expect, test } from 'bun:test'
import { Schema } from 'effect'
import { Stop } from './contract.ts'

const stop = (kind: string | null) => ({
  id: '0193a1f0-0000-7000-8000-000000000001',
  startedAt: 1_700_000_000_000,
  endedAt: 1_700_000_300_000,
  durationS: 300,
  lat: 4.6,
  lon: -74.08,
  kind,
  placeName: null,
  note: null,
  expense: null,
  fuel: null,
  photos: [],
})

describe('Stop', () => {
  test('keeps a stop readable when its kind is newer than this build', () => {
    expect(Schema.decodeUnknownSync(Stop)(stop('carwash')).kind).toBe('unknown')
  })

  test('decodes known kinds as themselves', () => {
    expect(Schema.decodeUnknownSync(Stop)(stop('fuel')).kind).toBe('fuel')
  })
})
