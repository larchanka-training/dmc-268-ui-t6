import { describe, expect, it } from 'vitest'

import { homeHref, sectionHref } from './navHref'

describe('nav links off the marketing page', () => {
  it('keeps in-page anchors on the home page', () => {
    expect(homeHref('/')).toBe('#top')
    expect(sectionHref('/', 'features')).toBe('#features')
  })

  it('points a legal page back at the home page', () => {
    expect(homeHref('/legal/impressum')).toBe('/')
    expect(sectionHref('/legal/terms/', 'how-it-works')).toBe('/#how-it-works')
  })
})
