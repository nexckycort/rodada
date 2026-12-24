import { describe, expect, test } from 'bun:test'
import { formatCode, isCompleteCode, normalizeCode } from './code'

describe('group codes', () => {
  test('read the same however they are typed', () => {
    expect(normalizeCode(' abcd-efgh ')).toBe('ABCDEFGH')
    expect(formatCode('abcdefgh')).toBe('ABCD-EFGH')
  })

  test('format while typing and stop at the last letter', () => {
    expect(formatCode('ab')).toBe('AB')
    expect(formatCode('abcd')).toBe('ABCD')
    expect(formatCode('abcde')).toBe('ABCD-E')
    expect(formatCode('ABCD-EFGHJK')).toBe('ABCD-EFGH')
  })

  test('are complete with eight letters', () => {
    expect(isCompleteCode('ABCD-EFG')).toBe(false)
    expect(isCompleteCode('ABCD-EFGH')).toBe(true)
  })
})
