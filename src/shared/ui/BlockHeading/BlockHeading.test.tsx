// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'

import { BlockHeading } from './BlockHeading'

// No @types/node here and Vitest zeroes `.css?raw`: load `fs` untyped to read the real stylesheets.
// Under jsdom `import.meta.url` is not a file URL, so the paths are relative to the project root,
// where Vitest runs.
const FS_MODULE = 'node:fs'
const { readFileSync } = (await import(/* @vite-ignore */ FS_MODULE)) as {
  readFileSync: (path: string, encoding: 'utf8') => string
}

interface CssRule {
  selector: string
  declarations: string
}

function cssRules(path: string): CssRule[] {
  const css = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({
    selector: (match[1] ?? '').trim().replace(/\s+/g, ' '),
    declarations: (match[2] ?? '').trim().replace(/\s+/g, ' '),
  }))
}

/** Classes, attributes and pseudo-classes of a simple selector: the middle part of specificity. */
function specificity(selector: string): number {
  return (selector.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) ?? []).length
}

afterEach(() => {
  cleanup()
})

describe('BlockHeading', () => {
  it('renders the text as a heading of the given level', () => {
    render(<BlockHeading level={2}>Числа по дням</BlockHeading>)
    expect(screen.getByRole('heading', { level: 2, name: 'Числа по дням' })).toBeTruthy()
  })

  it('uses the level the screen asks for', () => {
    render(<BlockHeading level={3}>Bitbucket Cloud</BlockHeading>)
    expect(screen.getByRole('heading', { level: 3, name: 'Bitbucket Cloud' })).toBeTruthy()
  })

  it('exposes an id so a table can name the heading', () => {
    render(
      <BlockHeading id="analytics-daily-numbers" level={2}>
        Числа по дням
      </BlockHeading>,
    )
    expect(screen.getByRole('heading', { name: 'Числа по дням' }).id).toBe(
      'analytics-daily-numbers',
    )
  })

  it('leaves the heading out of the focus order when no tabIndex is passed', () => {
    render(<BlockHeading level={2}>Числа по дням</BlockHeading>)
    expect(screen.getByRole('heading', { name: 'Числа по дням' }).hasAttribute('tabindex')).toBe(
      false,
    )
  })

  it('exposes the heading to a ref and keeps the tabIndex the caller sets', () => {
    const headingRef = createRef<HTMLHeadingElement>()
    render(
      <BlockHeading level={2} ref={headingRef} tabIndex={-1}>
        Правила ревью
      </BlockHeading>,
    )

    const heading = screen.getByRole('heading', { name: 'Правила ревью' })
    expect(headingRef.current).toBe(heading)
    expect(heading.getAttribute('tabindex')).toBe('-1')
    headingRef.current?.focus()
    expect(document.activeElement).toBe(heading)
  })

  it('keeps its own class next to the class of the caller', () => {
    render(
      <BlockHeading className="caller" level={2}>
        Числа по дням
      </BlockHeading>,
    )
    const classes = screen.getByRole('heading', { name: 'Числа по дням' }).className.split(' ')
    expect(classes).toContain('caller')
    expect(classes).toHaveLength(2)
  })
})

describe('the block-heading role', () => {
  const rules = cssRules('src/shared/ui/BlockHeading/BlockHeading.module.css')
  const heading = rules.find((rule) => rule.selector === '.heading')

  it('is 15px and weight 600 from the design-system token', () => {
    expect(heading?.declarations).toContain('font-size: var(--rv-fs-lg)')
    expect(heading?.declarations).toContain('font-weight: 600')
    const tokens = cssRules('src/shared/ui/styles/tokens.css')
    expect(tokens.some((rule) => rule.declarations.includes('--rv-fs-lg: 15px'))).toBe(true)
  })
})

describe('the focus ring of BlockHeading', () => {
  const ring = cssRules('src/shared/ui/BlockHeading/BlockHeading.module.css').filter((rule) =>
    rule.selector.includes(':focus-visible'),
  )
  const reset = cssRules('node_modules/antd/dist/reset.css').find((rule) =>
    rule.selector.includes('tabindex'),
  )

  it('is drawn as the design-system ring, on keyboard focus only', () => {
    expect(ring).toHaveLength(1)
    expect(ring[0]?.selector).toContain('.heading')
    expect(ring[0]?.declarations).toBe('outline: 2px solid var(--rv-link); outline-offset: 2px;')
  })

  it('is more specific than the reset, so the order of the stylesheets does not matter', () => {
    expect(reset?.declarations).toBe('outline: none;')
    expect(specificity(ring[0]?.selector ?? '')).toBeGreaterThan(specificity(reset?.selector ?? ''))
  })
})

describe('the RulesStatusPanel heading keeps its focus ring', () => {
  const ring = cssRules('src/widgets/repository-rules/ui/RulesStatusPanel.module.css').filter(
    (rule) => rule.selector.includes(':focus-visible') && rule.selector.includes('.label'),
  )
  const reset = cssRules('node_modules/antd/dist/reset.css').find((rule) =>
    rule.selector.includes('tabindex'),
  )

  it('stays on the panel heading and beats the Ant Design reset', () => {
    expect(ring).toHaveLength(1)
    expect(ring[0]?.declarations).toBe('outline: 2px solid var(--rv-link); outline-offset: 2px;')
    expect(specificity(ring[0]?.selector ?? '')).toBeGreaterThan(specificity(reset?.selector ?? ''))
  })
})

describe('screens do not size a block heading themselves', () => {
  /** A block heading on a screen: `.label`, the layout class `blockHeading`, or a bare `h1`–`h6`. */
  const headingSelector = /\.label(?![\w-])|\.blockHeading(?![\w-])|(?:^|[\s>+~])h[1-6](?![\w-])/
  const screenCss = [
    'src/widgets/repository-rules/ui/RulesStatusPanel.module.css',
    'src/widgets/run-inspector/ui/RunInspector.module.css',
    'src/pages/analytics/AnalyticsPage.module.css',
    'src/pages/analytics/ui/TodayBudget.module.css',
    'src/features/bitbucket-connections/ui/BitbucketConnectionsPanel.module.css',
  ]

  it('sets no font-size or font-weight on a block-heading rule', () => {
    for (const path of screenCss) {
      const headingRules = cssRules(path).filter((rule) => headingSelector.test(rule.selector))
      expect(headingRules.length, path).toBeGreaterThan(0)
      for (const rule of headingRules) {
        expect(rule.declarations, `${path} ${rule.selector}`).not.toMatch(/font-size|font-weight/)
      }
    }
  })

  it('does not style the diff heading in the run page stylesheet', () => {
    const headingRules = cssRules('src/pages/runs/RunDetailPage.module.css').filter((rule) =>
      headingSelector.test(rule.selector),
    )
    expect(headingRules).toHaveLength(0)
  })

  it('does not use an Ant Design title for the Bitbucket block', () => {
    const source = readFileSync(
      'src/features/bitbucket-connections/ui/BitbucketConnectionsPanel.tsx',
      'utf8',
    )
    expect(source).not.toContain('Title level={3}')
    expect(source).toContain('BlockHeading')
  })

  it('is listed in the design system and has a Storybook story', () => {
    const designSystem = readFileSync('docs/DESIGN_SYSTEM.md', 'utf8')
    const section = designSystem.slice(
      designSystem.indexOf('## 2. Как устроено'),
      designSystem.indexOf('## 3. Цвет'),
    )
    expect(section).toContain('`BlockHeading`')
    const story = readFileSync('src/shared/ui/BlockHeading/BlockHeading.stories.tsx', 'utf8')
    expect(story).toContain("title: 'Свои компоненты/BlockHeading'")
  })
})
