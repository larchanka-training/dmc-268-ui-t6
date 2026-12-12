import { describe, expect, it } from 'vitest'

import { LEGAL_PAGE_PATHS, landingOriginFromDocsUrl, legalPageHref } from './legalLinks'

const FS_MODULE = 'node:fs'
const { readFileSync } = (await import(/* @vite-ignore */ FS_MODULE)) as {
  readFileSync: (path: string, encoding: 'utf8') => string
}

function legalPathsIn(source: string): Set<string> {
  return new Set(source.match(/\/legal\/[a-z-]+/g) ?? [])
}

describe('legal page links', () => {
  it('uses the docs URL origin, including a path that is not /docs', () => {
    expect(landingOriginFromDocsUrl('https://staging.dmc268-t6.axyi.ru/docs')).toBe(
      'https://staging.dmc268-t6.axyi.ru',
    )
    expect(landingOriginFromDocsUrl('https://example.com/docs/')).toBe('https://example.com')
    expect(landingOriginFromDocsUrl('https://example.com/guide')).toBe('https://example.com')
  })

  it('matches the /legal paths published by the landing catalog and the docs footer', () => {
    const expected = new Set(LEGAL_PAGE_PATHS.map((page) => page.path))
    expect(legalPathsIn(readFileSync('landing/src/legal/catalog.ts', 'utf8'))).toEqual(expected)
    expect(legalPathsIn(readFileSync('docs-site/components/legal-footer.tsx', 'utf8'))).toEqual(
      expected,
    )
  })

  it('points every legal page at that origin', () => {
    expect(legalPageHref('https://staging.dmc268-t6.axyi.ru/docs', '/legal/impressum')).toBe(
      'https://staging.dmc268-t6.axyi.ru/legal/impressum',
    )
    expect(LEGAL_PAGE_PATHS.map((page) => page.path)).toEqual([
      '/legal/impressum',
      '/legal/privacy',
      '/legal/terms',
      '/legal/refund',
      '/legal/cookies',
      '/legal/withdrawal',
      '/legal/dpa',
    ])
  })
})
