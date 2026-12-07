import { ConfigProvider } from 'effect'

export const TEST_ORIGIN = 'http://localhost:3000'

export const testConfig = (overrides: Record<string, string> = {}) =>
  ConfigProvider.layer(
    ConfigProvider.fromUnknown({
      NODE_ENV: 'test',
      BETTER_AUTH_SECRET: 'test-secret-with-at-least-32-characters',
      BETTER_AUTH_URL: TEST_ORIGIN,
      ...overrides,
    })
  )
