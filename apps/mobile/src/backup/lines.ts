const NEWLINE = 0x0a

export type LineReader = {
  readonly push: (chunk: Uint8Array) => string[]
  readonly end: () => string[]
}

export const lineReader = (): LineReader => {
  const decoder = new TextDecoder()
  const pending: Uint8Array[] = []
  const flush = () => {
    const bytes = joinBytes(pending)
    pending.length = 0
    return bytes.length === 0 ? [] : [decoder.decode(bytes)]
  }
  const push = (chunk: Uint8Array): string[] => {
    const cut = chunk.indexOf(NEWLINE)
    if (cut === -1) {
      pending.push(chunk)
      return []
    }
    pending.push(chunk.subarray(0, cut))
    return [...flush(), ...push(chunk.subarray(cut + 1))]
  }
  return { push, end: flush }
}

const joinBytes = (chunks: readonly Uint8Array[]) => {
  const joined = new Uint8Array(
    chunks.reduce((length, chunk) => length + chunk.length, 0)
  )
  chunks.reduce((offset, chunk) => {
    joined.set(chunk, offset)
    return offset + chunk.length
  }, 0)
  return joined
}
