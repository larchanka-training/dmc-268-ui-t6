// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { IconAnalytics, IconAudit, IconPlayground, IconRuns } from './icons'

afterEach(() => {
  cleanup()
})

describe('navigation icons', () => {
  it.each([
    ['IconAudit', IconAudit],
    ['IconAnalytics', IconAnalytics],
    ['IconPlayground', IconPlayground],
  ] as const)(
    '%s is a stroke icon that takes its size from the parent, with no color of its own',
    (_name, Icon) => {
      const { container } = render(<Icon />)
      const svg = container.querySelector('svg')
      expect(svg?.getAttribute('width')).toBe('1em')
      expect(svg?.getAttribute('height')).toBe('1em')
      expect(svg?.getAttribute('stroke')).toBe('currentColor')
      expect(svg?.getAttribute('fill')).toBe('none')
    },
  )

  it('does not redraw IconRuns', () => {
    const { container } = render(<IconRuns />)
    expect(container.querySelector('circle')).not.toBeNull()
  })
})
