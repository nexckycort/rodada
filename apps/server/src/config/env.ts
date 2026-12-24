import { Config, Schema } from 'effect'

export const env = {
  host: Config.String('HOST').pipe(Config.withDefault('127.0.0.1')),
  port: Config.Port('PORT').pipe(Config.withDefault(4000)),
  databaseUrl: Config.Redacted('DATABASE_URL'),
  betterAuthSecret: Config.Redacted('BETTER_AUTH_SECRET'),
  betterAuthUrl: Config.String('BETTER_AUTH_URL').pipe(
    Config.withDefault('http://localhost:4000')
  ),
  uploadsDir: Config.String('UPLOADS_DIR').pipe(Config.withDefault('uploads')),
  resendApiKey: Config.option(Config.Redacted('RESEND_API_KEY')),
  mailFrom: Config.String('MAIL_FROM').pipe(
    Config.withDefault('Rodada <hola@rodada.evuo.cc>')
  ),
  webOrigins: Config.Array(Schema.String, 'WEB_ORIGINS').pipe(
    Config.withDefault([])
  ),
  graphhopperUrl: Config.option(Config.String('GRAPHHOPPER_URL')),
  photonUrl: Config.option(Config.String('PHOTON_URL')),
  routingPlansPerHour: Config.Int('ROUTING_PLANS_PER_HOUR').pipe(
    Config.withDefault(60)
  ),
  routingSearchesPerHour: Config.Int('ROUTING_SEARCHES_PER_HOUR').pipe(
    Config.withDefault(300)
  ),
  isDev: Config.String('NODE_ENV').pipe(
    Config.withDefault('production'),
    Config.map((nodeEnv) => nodeEnv !== 'production')
  ),
}
