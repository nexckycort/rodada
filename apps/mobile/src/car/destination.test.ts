import { describe, expect, test } from 'bun:test'
import { parseDestination } from './destination'

const NOTHING = { tolls: false, highways: false }

describe('parseDestination', () => {
  test('takes a coordinate', () => {
    expect(parseDestination('geo:4.65,-74.05')).toEqual({
      point: { lat: 4.65, lon: -74.05 },
      query: null,
      avoid: NOTHING,
    })
  })

  test('takes a place to search for', () => {
    expect(
      parseDestination('geo:0,0?q=Parque+de+la+93%2C+Bogot%C3%A1&mode=l')
    ).toEqual({
      point: null,
      query: 'Parque de la 93, Bogotá',
      avoid: NOTHING,
    })
  })

  test('takes a labelled coordinate and what to avoid', () => {
    expect(parseDestination('geo:0,0?q=4.65,-74.05(Mi+casa)&avoid=tf')).toEqual(
      {
        point: { lat: 4.65, lon: -74.05 },
        query: 'Mi casa',
        avoid: { tolls: true, highways: false },
      }
    )
  })

  test('keeps a broken escape instead of failing', () => {
    expect(parseDestination('geo:0,0?q=100%')?.query).toBe('100%')
  })

  test('ignores requests without a place', () => {
    expect(parseDestination('geo:0,0')).toBeNull()
    expect(parseDestination('google.navigation:q=x')).toBeNull()
    expect(parseDestination('geo:200,10')).toBeNull()
  })
})
