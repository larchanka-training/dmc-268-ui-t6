import assert from 'node:assert/strict'
import test from 'node:test'
import { parseGitHubAppUrl } from '../lib/shared.ts'

test('builds the public GitHub App page URL, not the installation one', () => {
  assert.equal(
    parseGitHubAppUrl('dmc268-t6-reviewer'),
    'https://github.com/apps/dmc268-t6-reviewer',
  )
})

test('gives no URL for an unset or invalid slug', () => {
  for (const slug of [undefined, '', 'Bad Slug/../x']) {
    assert.equal(parseGitHubAppUrl(slug), null)
  }
})
