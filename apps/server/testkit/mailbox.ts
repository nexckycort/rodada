import { Effect, Layer } from 'effect'
import { Mailer } from '../src/modules/auth/mailer.ts'

export const mailbox = () => {
  const sent: { email: string; code: string }[] = []
  return {
    sent,
    layer: Layer.succeed(Mailer, {
      sendCode: (email, code) =>
        Effect.sync(() => void sent.push({ email, code })),
    }),
  }
}
