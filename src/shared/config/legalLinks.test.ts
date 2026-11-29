import { describe, expect, it } from 'vitest'

import { LEGAL_PAGE_PATHS, landingOriginFromDocsUrl, legalPageHref } from './legalLinks'

describe('legal page links', () => {
  it('strips a trailing /docs so the pages stay on the landing host', () => {
    expect(landingOriginFromDocsUrl('https://staging.dmc268-t6.axyi.ru/docs')).toBe(
      'https://staging.dmc268-t6.axyi.ru',
    )
    expect(landingOriginFromDocsUrl('https://example.com/docs/')).toBe('https://example.com')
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
