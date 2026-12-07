import reactDoctor from 'eslint-plugin-react-doctor'
import base from '../../.oxlintrc.json' with { type: 'json' }

const { recommended, 'react-native': reactNative } = reactDoctor.configs

export default {
  extends: [base],
  ignorePatterns: ['e2e/**'],
  plugins: ['eslint', 'oxc', 'react', 'unicorn', 'typescript', 'import'],
  jsPlugins: [
    { name: 'react-doctor', specifier: 'eslint-plugin-react-doctor' },
    { name: 'rodada', specifier: '../../scripts/lint/no-comments.js' },
    { name: 'rodada-style', specifier: '../../scripts/lint/rodada-style.js' },
    {
      name: 'rodada-colors',
      specifier: '../../scripts/lint/no-hard-coded-colors.js',
    },
  ],
  settings: {
    'react-doctor': {
      portedRuleMode: 'curated',
      capabilities: ['expo', 'react-native', 'react-compiler', 'reanimated'],
    },
  },
  rules: {
    ...recommended.rules,
    ...reactNative.rules,
    'eslint/no-console': 'warn',
    'import/no-cycle': ['error', { ignoreTypes: true }],
    'rodada/no-comments': 'error',
    'rodada-style/no-import-alias': 'error',
    'rodada-style/no-namespace-import': 'error',
    'rodada-style/no-import-type-expression': 'error',
    'rodada-style/worklet-uses-declared-helpers': 'error',
    'rodada-style/no-json-parse-cast': 'error',
    'rodada-colors/no-hard-coded-colors': 'error',
    'react/jsx-no-constructed-context-values': 'off',
    'react/no-array-index-key': 'off',
    'react/style-prop-object': ['warn', { allow: ['StatusBar'] }],
  },
  overrides: [
    {
      files: ['**/app.config.ts', '**/*.test.ts'],
      rules: { 'rodada-colors/no-hard-coded-colors': 'off' },
    },
  ],
}
