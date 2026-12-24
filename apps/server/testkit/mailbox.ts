import { Effect, Layer } from 'effect'
import { type Mail, Mailer, MailNotSent } from '../src/modules/auth/mailer.ts'

export const mailbox = (options: { readonly rejects?: string[] } = {}) => {
  const sent: { email: string; code: string }[] = []
  const mails: Mail[] = []
  const rejects = new Set(options.rejects)
  return {
    sent,
    mails,
    rejects,
    layer: Layer.succeed(Mailer, {
      send: (mail) =>
        rejects.has(mail.to)
          ? Effect.fail(new MailNotSent({ cause: 'rejected' }))
          : Effect.sync(() => void mails.push(mail)),
      sendCode: (email, code) =>
        Effect.sync(() => void sent.push({ email, code })),
    }),
  }
}
