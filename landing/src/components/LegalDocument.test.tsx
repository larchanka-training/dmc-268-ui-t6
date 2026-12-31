// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { App } from '../App'
import { BRAND_NAME } from '../brand'
import { legalPageTitle } from '../legal/catalog'
import { DEMO_NOTICE } from '../legal/seller'
import { LegalDocument } from './LegalDocument'

const NOTICE = 'Демо: продавец вымышленный, платежи тестовые'

describe('legal pages', () => {
  it('shows the fictional-seller notice and the §5 DDG fields on the Impressum', () => {
    render(<LegalDocument id="impressum" />)

    expect(screen.getByRole('note').textContent).toBe(NOTICE)
    expect(NOTICE).toBe(DEMO_NOTICE)
    expect(screen.getByText(/Beispiel Review GmbH \(GmbH\)/)).toBeTruthy()
    expect(screen.getByText('Musterstraße 1, 10115 Berlin, Germany')).toBeTruthy()
    expect(screen.getByText('Geschäftsführer').nextElementSibling?.textContent).toBe(
      'Max Mustermann',
    )
    expect(screen.getByText('legal@example.com')).toBeTruthy()
    expect(screen.getByText('+49 30 00000000')).toBeTruthy()
    expect(screen.getByText('Amtsgericht Charlottenburg')).toBeTruthy()
    expect(screen.getByText('HRB 000000 B')).toBeTruthy()
    expect(screen.getByText('DE000000000')).toBeTruthy()
    expect(screen.getByText(/not willing and not obliged/)).toBeTruthy()
    expect(screen.getByText(/§ 36 VSBG/)).toBeTruthy()
    expect(document.title).toBe(`${legalPageTitle('impressum')} — ${BRAND_NAME}`)
  })

  it.each(['privacy', 'terms', 'refund', 'cookies', 'withdrawal', 'dpa'] as const)(
    'marks the %s page as a fictional seller',
    (id) => {
      render(<LegalDocument id={id} />)
      expect(screen.getByRole('note').textContent).toBe(NOTICE)
      expect(document.title).toBe(`${legalPageTitle(id)} — ${BRAND_NAME}`)
    },
  )

  it('describes the real data flows, retention and California rights', () => {
    render(<LegalDocument id="privacy" />)
    expect(screen.getAllByText(/numeric GitHub id, login, name/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/avatar URL/).length).toBeGreaterThan(0)
    expect(screen.getByText(/refresh_token/)).toBeTruthy()
    expect(screen.getByText(/sent to the configured LLM provider/)).toBeTruthy()
    expect(screen.getByText(/Payments through Stripe/)).toBeTruthy()
    expect(screen.getByText(/90 days/)).toBeTruthy()
    expect(screen.getByText(/Bitbucket Cloud \(Atlassian\)/)).toBeTruthy()
    expect(screen.getByText(/GitLab\. Repository access, merge requests/)).toBeTruthy()
    expect(screen.getByText('Sign-in session records: 30 days from sign-in.')).toBeTruthy()
    expect(
      screen.getByText(
        /Invoice retention follows the mock jurisdiction and is confirmed by counsel before live/,
      ),
    ).toBeTruthy()
    expect(screen.getByText(/EU-US Data Privacy Framework/)).toBeTruthy()
    expect(screen.getByText(/hosting provider.s country/)).toBeTruthy()
    expect(screen.getByText(/Art\. 6\(1\)\(b\)/)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'California (CCPA/CPRA)' })).toBeTruthy()
  })

  it('states the consumer withdrawal rule, the consent texts and the checkout checkbox', () => {
    render(<LegalDocument id="terms" />)
    expect(screen.getAllByText(/14 days/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/immediate start/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/unspent remainder/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/spent in full/).length).toBeGreaterThan(0)
    expect(screen.getByText(/every customer, including a customer who has no/)).toBeTruthy()
    expect(screen.getByText(/Federal Republic of Germany/)).toBeTruthy()
    expect(screen.getByText(/not a warranty/)).toBeTruthy()
    expect(screen.getByText(/Product Liability Act/)).toBeTruthy()
    expect(screen.getByText(/Statutory rights of consumers are not limited/)).toBeTruthy()
    expect(screen.getAllByText(/renews automatically/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Text version 2026-12-12/)).toBeTruthy()
    expect(screen.getByText(/lasts 12 months from the moment it is granted/)).toBeTruthy()
    expect(screen.getByText(/fees paid in the 12 months before the claim/)).toBeTruthy()
    expect(screen.queryByText(/custom_text/)).toBeNull()
    const withdrawalSection = screen.getByRole('heading', {
      name: 'Consumers: 14-day right of withdrawal',
    }).nextElementSibling
    expect(withdrawalSection).toBeInstanceOf(HTMLElement)
    const withdrawalCopy = within(withdrawalSection as HTMLElement)
    expect(withdrawalCopy.getByText(/We keep the used part/)).toBeTruthy()
    expect(withdrawalCopy.getByText(/return the unspent remainder/)).toBeTruthy()
    expect(withdrawalCopy.getByText(/spent in full/)).toBeTruthy()
    expect(screen.getByText(/I ask you to start the service immediately/)).toBeTruthy()
    expect(screen.getByText(/I allow this amount to be charged/)).toBeTruthy()
    expect(screen.getByText(/Save the card for later top-ups/)).toBeTruthy()
    expect(screen.getByText(/The subscription renews automatically/)).toBeTruthy()
    expect(screen.getByText(/Payment confirmed/)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Checkout acceptance' })).toBeTruthy()
    const origin = window.location.origin
    expect(screen.getByRole('link', { name: 'Terms of Service' }).getAttribute('href')).toBe(
      `${origin}/legal/terms`,
    )
    const refundLinks = screen.getAllByRole('link', { name: 'Refund & Cancellation Policy' })
    expect(refundLinks.map((link) => link.getAttribute('href')).sort()).toEqual(
      ['/legal/refund', `${origin}/legal/refund`].sort(),
    )
    const withdrawalLinks = screen.getAllByRole('link', { name: 'right of withdrawal' })
    expect(withdrawalLinks.length).toBeGreaterThanOrEqual(2)
    for (const link of withdrawalLinks) {
      expect(link.getAttribute('href')).toMatch(/\/legal\/withdrawal$/)
    }
  })

  it('links the refund policy to the withdrawal form', () => {
    render(<LegalDocument id="refund" />)
    expect(screen.getByText(/return the unspent remainder/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'right of withdrawal' }).getAttribute('href')).toBe(
      '/legal/withdrawal',
    )
  })

  it('records the storage audit and does not ask for cookie consent', () => {
    render(<LegalDocument id="cookies" />)
    expect(screen.getByText('refresh_token')).toBeTruthy()
    expect(screen.getByText('dmc_language')).toBeTruthy()
    expect(screen.getByText('dmc_theme_mode')).toBeTruthy()
    expect(screen.getByText('dmc_current_workspace')).toBeTruthy()
    expect(screen.getByText(/consent banner is not shown/)).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Cookie consent' })).toBeNull()
  })

  it('publishes the withdrawal instructions and the model form', () => {
    render(<LegalDocument id="withdrawal" />)
    expect(screen.getByRole('heading', { name: 'Widerrufsbelehrung' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Muster-Widerrufsformular' })).toBeTruthy()
    expect(screen.getAllByText(/Beispiel Review GmbH/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/legal@example.com/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Unterschrift/)).toBeTruthy()
  })

  it('lists the subprocessors the product actually calls, including the LLM endpoint', () => {
    render(<LegalDocument id="dpa" />)
    expect(screen.getByText('GitHub')).toBeTruthy()
    expect(screen.getByText('Stripe')).toBeTruthy()
    expect(screen.getByText(/api\.eurouter\.ai/)).toBeTruthy()
    expect(screen.getByText('Bitbucket Cloud (Atlassian)')).toBeTruthy()
    expect(screen.getByText('GitLab')).toBeTruthy()
    expect(screen.getByText('Course virtual private server')).toBeTruthy()
    expect(screen.getAllByText(/pull request diff/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Hetzner Cloud is not this host/)).toBeTruthy()
  })
})

describe('landing routes', () => {
  afterEach(() => {
    history.replaceState(null, '', '/')
  })
  it('opens a legal page from its path and keeps the marketing page off it', () => {
    history.replaceState(null, '', '/legal/privacy')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: /Less reviewing/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'How it works' }).getAttribute('href')).toBe(
      '/#how-it-works',
    )
    const footer = screen.getByRole('navigation', { name: 'Legal' })
    const hrefs = Array.from(footer.querySelectorAll('a'), (link) => link.getAttribute('href'))
    expect(hrefs).toEqual([
      '/legal/impressum',
      '/legal/privacy',
      '/legal/terms',
      '/legal/refund',
      '/legal/cookies',
      '/legal/withdrawal',
      '/legal/dpa',
    ])
  })

  it('does not add a pricing page', () => {
    history.replaceState(null, '', '/legal/terms')
    render(<App />)
    expect(screen.queryByRole('link', { name: /pricing/i })).toBeNull()
  })
})
