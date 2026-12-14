import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Features } from './Features'

describe('Features', () => {
  it('describes both auto-review modes on the reviews card', () => {
    render(<Features />)

    expect(
      screen.getByText(/With auto-review on, every open pull request is reviewed/),
    ).toBeTruthy()
    expect(screen.getByText(/only pull requests labeled ai-review are reviewed/)).toBeTruthy()
  })

  it('shows the six feature cards in order', () => {
    render(<Features />)

    const section = screen.getByRole('region', { name: 'Signal, not noise.' })
    const titles = within(section)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent)
    expect(titles).toEqual([
      'AI-powered reviews',
      'Full transparency',
      'Less noise, more signal',
      'Merge protection',
      'Code index',
      'Branch filter',
    ])
  })
})
