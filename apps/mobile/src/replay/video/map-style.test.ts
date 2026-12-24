import { expect, test } from 'bun:test'
import { withoutLabels } from './map-style'

test('withoutLabels keeps the map and drops the text that would end up upside down', () => {
  const style = {
    version: 8,
    sources: { planet: { type: 'vector' } },
    layers: [
      { id: 'water', type: 'fill', paint: { 'fill-opacity': 1 } },
      { id: 'cities', type: 'symbol' },
    ],
  }
  expect(JSON.parse(withoutLabels(JSON.stringify(style)))).toEqual({
    ...style,
    layers: [style.layers[0]],
  })
})

test('withoutLabels rejects a page that is not a style', () => {
  expect(() => withoutLabels('<html>')).toThrow()
  expect(() => withoutLabels('{"version":8}')).toThrow()
})
