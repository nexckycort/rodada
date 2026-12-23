import { Context, Data, Effect, Layer, Semaphore } from 'effect'

const TESSERACT = '/usr/bin/tesseract'
const PSM_SINGLE_LINE = '7'
const ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

const PNG_DATA_URL = /^data:image\/png;base64,(?<base64>[A-Za-z\d+/]+=*)$/

export class CaptchaSolveError extends Data.TaggedError('CaptchaSolveError')<{
  readonly cause: unknown
}> {}

export class CaptchaSolver extends Context.Service<
  CaptchaSolver,
  {
    solve(image: string): Effect.Effect<string, CaptchaSolveError>
  }
>()('@rodada/server/modules/documents/captcha-solver', {
  make: Effect.gen(function* () {
    const permits = yield* Semaphore.make(1)

    return {
      solve: (image) =>
        solve(image).pipe(
          Effect.withSpan('CaptchaSolver.solve'),
          permits.withPermits(1)
        ),
    }
  }),
}) {
  static readonly layer = Layer.effect(CaptchaSolver, CaptchaSolver.make)
}
const solve = Effect.fn('CaptchaSolver.ocr')(function* (image: string) {
  const png = image.match(PNG_DATA_URL)?.groups?.base64
  if (!png) return yield* new CaptchaSolveError({ cause: 'not a png data url' })

  const run = Bun.spawn(
    [
      TESSERACT,
      'stdin',
      'stdout',
      '--psm',
      PSM_SINGLE_LINE,
      '-c',
      `tessedit_char_whitelist=${ALPHABET}`,
    ],
    { stdin: 'pipe', stdout: 'pipe', stderr: 'ignore' }
  )
  const answer = yield* Effect.tryPromise({
    try: async () => {
      const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0))
      await run.stdin.write(bytes)
      await run.stdin.end()
      const [text, code] = await Promise.all([
        new Response(run.stdout).text(),
        run.exited,
      ])
      if (code !== 0) throw new Error(`tesseract exited with ${code}`)
      return text.trim().replace(/\s+/g, '')
    },
    catch: (cause) => new CaptchaSolveError({ cause }),
  }).pipe(
    Effect.ensuring(
      Effect.sync(() => {
        run.kill()
      })
    )
  )
  if (answer.length < 3) {
    return yield* new CaptchaSolveError({ cause: `unusable answer ${answer}` })
  }
  return answer
})
