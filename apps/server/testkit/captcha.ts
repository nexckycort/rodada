import { Effect, Layer } from 'effect'
import { CaptchaSolver } from '../src/modules/documents/captcha-solver.ts'

export const captchaSolves = (answers: readonly string[]) => {
  const solves: string[] = []
  const layer = Layer.succeed(
    CaptchaSolver,
    CaptchaSolver.of({
      solve: (image) => {
        void image
        const answer = answers[solves.length] ?? answers.at(-1) ?? ''
        solves.push(answer)
        return Effect.succeed(answer)
      },
    })
  )
  return { solves, layer }
}
