import { describe, expect, test } from 'bun:test'
import {
  type BackupEntry,
  entryLine,
  headerLine,
  isBackupHeader,
  readEntry,
} from './format'
import { lineReader } from './lines'

const document: BackupEntry = {
  type: 'garage',
  id: '0193a1f0-0000-7000-8000-000000000001',
  bikeId: '0193a1f0-0000-7000-8000-000000000002',
  editedAt: 1_700_000_000_000,
  data: {
    type: 'document',
    kind: 'soat',
    name: null,
    expiresOn: '2027-03-04',
    cost: null,
    note: 'Póliza de la ñata\nsegunda línea',
  },
}

describe('backup file', () => {
  test('reads back what it wrote', () => {
    expect(readEntry(entryLine(document))).toEqual(document)
  })

  test('keeps a planned route whole', () => {
    const route: BackupEntry = {
      type: 'route',
      id: 'route-1',
      name: 'Alto de Letras',
      source: 'gpx',
      distanceM: 80_000,
      gainM: 3200,
      lossM: null,
      createdAt: 1_700_000_000_000,
      data: {
        points: [
          [5.1, -75.4, 2100],
          [5.2, -75.5, null],
        ],
        elevation: [[0, 2100]],
        loose: false,
      },
    }
    expect(readEntry(entryLine(route))).toEqual(route)
  })

  test('recognizes its own header only', () => {
    expect(isBackupHeader(headerLine(1))).toBe(true)
    expect(
      isBackupHeader('{"type":"rodada-backup","version":99,"createdAt":1}')
    ).toBe(false)
    expect(isBackupHeader('<gpx version="1.1">')).toBe(false)
  })

  test('skips a damaged line instead of failing the restore', () => {
    expect(readEntry('{"type":"garage","id":')).toBeNull()
  })

  test('puts lines back together across chunks, accents included', () => {
    const lines = [headerLine(1), entryLine(document), entryLine(document)]
    const bytes = new TextEncoder().encode(`${lines.join('\n')}\n`)
    const reader = lineReader()
    const read = Array.from({ length: Math.ceil(bytes.length / 7) }, (_, i) =>
      reader.push(bytes.subarray(i * 7, (i + 1) * 7))
    ).flat()
    expect([...read, ...reader.end()]).toEqual(lines)
  })

  test('keeps a last line without a newline', () => {
    const reader = lineReader()
    reader.push(new TextEncoder().encode('uno\ndos'))
    expect(reader.end()).toEqual(['dos'])
  })
})
