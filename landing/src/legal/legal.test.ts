import { describe, expect, it } from 'vitest'

import {
  checkoutAcceptanceMessage,
  CONSENT_VERSION,
  consentTextsForVersion,
  postPaymentConfirmation,
} from './consents'
import { STORAGE_AUDIT } from './audit'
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

describe('cookie audit', () => {
  it('has no optional cookies', () => {
    expect(
      STORAGE_AUDIT.filter((entry) => entry.kind === 'cookie').map((entry) => entry.name),
    ).toEqual(['refresh_token'])
    expect(STORAGE_AUDIT.some((entry) => entry.kind === 'cookie' && !entry.essential)).toBe(false)
  })
})

const STAGING_ORIGIN = 'https://staging.dmc268-t6.axyi.ru'

describe('checkout acceptance text', () => {
  it('uses absolute markdown links for the staging origin and fits Stripe’s 1200-character field', () => {
    expect(checkoutAcceptanceMessage(STAGING_ORIGIN)).toBe(
      'I agree to the [Terms of Service](https://staging.dmc268-t6.axyi.ru/legal/terms) and the [Refund & Cancellation Policy](https://staging.dmc268-t6.axyi.ru/legal/refund). This checkout links to the [right of withdrawal](https://staging.dmc268-t6.axyi.ru/legal/withdrawal), including the model form. You can turn auto-recharge off online from the product before the next charge.',
    )
    expect(checkoutAcceptanceMessage(STAGING_ORIGIN).length).toBeLessThanOrEqual(1200)
  })

  it('links the confirmation to withdrawal and says how to turn auto-recharge off', () => {
    const confirmation = postPaymentConfirmation(STAGING_ORIGIN)
    expect(confirmation).toContain(
      '[right of withdrawal](https://staging.dmc268-t6.axyi.ru/legal/withdrawal)',
    )
    expect(confirmation).toContain(
      'You can turn auto-recharge off online from the product before the next charge.',
    )
  })
})

describe('consent version', () => {
  it('pins every consent text to the version, so a text edit fails until the version changes', async () => {
    const bytes = new TextEncoder().encode(consentTextsForVersion(STAGING_ORIGIN).join('\n'))
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    const sha256 = [...new Uint8Array(digest)]
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('')
    expect({ version: CONSENT_VERSION, sha256 }).toEqual({
      version: '2026-12-12',
      sha256: '038f59c9efc26b36e0e9cd024d2049870c45fe48b3ef65a4918ae80704ef6cf5',
    })
  })
})
