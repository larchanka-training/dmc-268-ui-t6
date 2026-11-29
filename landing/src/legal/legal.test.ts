import { describe, expect, it } from 'vitest'

import { CHECKOUT_ACCEPTANCE_MESSAGE, CONSENT_VERSION } from './consents'
import { needsCookieBanner, STORAGE_AUDIT } from './audit'
import { legalPageFromPath } from './catalog'
import { SELLER } from './seller'

describe('seller record', () => {
  it('uses the ADR 0002 §12 placeholders and an example.com address', () => {
    expect(SELLER).toEqual({
      companyName: 'Beispiel Review GmbH',
      legalForm: 'GmbH',
      street: 'Musterstraße 1',
      postalCode: '10115',
      city: 'Berlin',
      country: 'Germany',
      managingDirector: 'Max Mustermann',
      email: 'legal@example.com',
      phone: '+49 30 00000000',
      registerCourt: 'Amtsgericht Charlottenburg',
      registerNumber: 'HRB 000000 B',
      vatId: 'DE000000000',
    })
    expect(SELLER.email.endsWith('@example.com')).toBe(true)
    expect(SELLER.registerNumber).toContain('000000')
    expect(SELLER.vatId).toBe('DE000000000')
    expect(SELLER.phone).toContain('00000000')
  })
})

describe('legal paths', () => {
  it('maps each legal path and ignores the marketing page and a trailing slash', () => {
    expect(legalPageFromPath('/legal/impressum')).toBe('impressum')
    expect(legalPageFromPath('/legal/privacy/')).toBe('privacy')
    expect(legalPageFromPath('/legal/terms')).toBe('terms')
    expect(legalPageFromPath('/legal/refund')).toBe('refund')
    expect(legalPageFromPath('/legal/cookies')).toBe('cookies')
    expect(legalPageFromPath('/legal/withdrawal')).toBe('withdrawal')
    expect(legalPageFromPath('/legal/dpa')).toBe('dpa')
    expect(legalPageFromPath('/')).toBeNull()
    expect(legalPageFromPath('/pricing')).toBeNull()
  })
})

describe('cookie banner rule', () => {
  it('stays off for the real audit, because the only cookie is essential', () => {
    expect(
      STORAGE_AUDIT.filter((entry) => entry.kind === 'cookie').map((entry) => entry.name),
    ).toEqual(['refresh_token'])
    expect(needsCookieBanner(STORAGE_AUDIT)).toBe(false)
  })

  it('turns on when a non-essential cookie is added', () => {
    expect(
      needsCookieBanner([
        ...STORAGE_AUDIT,
        {
          name: 'ads',
          kind: 'cookie',
          essential: false,
          purpose: 'marketing',
          lifetime: '1 year',
        },
      ]),
    ).toBe(true)
  })
})

describe('checkout acceptance text', () => {
  it('names Terms and the Refund Policy and fits Stripe’s 1200-character field', () => {
    expect(CHECKOUT_ACCEPTANCE_MESSAGE).toContain('/legal/terms')
    expect(CHECKOUT_ACCEPTANCE_MESSAGE).toContain('/legal/refund')
    expect(CHECKOUT_ACCEPTANCE_MESSAGE.length).toBeLessThanOrEqual(1200)
    expect(CONSENT_VERSION).toBe('2026-11-28')
  })
})
