import base from '../../.oxlintrc.json' with { type: 'json' }

export default {
  extends: [base],
  jsPlugins: [
    { name: 'rodada', specifier: '../../scripts/lint/no-comments.js' },
  ],
  rules: { 'rodada/no-comments': 'error' },
}
