import { render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { Footer } from './Footer'

afterEach(() => {
  vi.unstubAllEnvs()
})

it('links to the public GitHub App page when the slug is configured', () => {
  vi.stubEnv('VITE_GITHUB_APP_SLUG', 'ai-codereviewer-bot')
  render(<Footer />)

  const link = screen.getByRole('link', { name: 'GitHub App' })
  expect(link.getAttribute('href')).toBe('https://github.com/apps/ai-codereviewer-bot')
})

it.each(['', 'Bad Slug/../x'])('omits the GitHub App link for slug %j', (slug) => {
  vi.stubEnv('VITE_GITHUB_APP_SLUG', slug)
  render(<Footer />)

  expect(screen.queryByRole('link', { name: 'GitHub App' })).toBeNull()
})
