import type { TFunction } from 'i18next'

/** Paths of the landing legal pages. Keep them aligned with landing/src/legal/catalog.ts. */
export const LEGAL_PAGE_PATHS = [
  { id: 'impressum', path: '/legal/impressum' },
  { id: 'privacy', path: '/legal/privacy' },
  { id: 'terms', path: '/legal/terms' },
  { id: 'refund', path: '/legal/refund' },
  { id: 'cookies', path: '/legal/cookies' },
  { id: 'withdrawal', path: '/legal/withdrawal' },
  { id: 'dpa', path: '/legal/dpa' },
] as const

export type LegalPageId = (typeof LEGAL_PAGE_PATHS)[number]['id']

/** The landing origin that serves /docs, so legal links stay on that host. */
export function landingOriginFromDocsUrl(docsUrl: string): string {
  const url = new URL(docsUrl)
  url.hash = ''
  url.search = ''
  url.pathname = url.pathname.replace(/\/docs\/?$/, '') || '/'
  if (url.pathname !== '/' && url.pathname.endsWith('/')) {
    url.pathname = url.pathname.slice(0, -1)
  }
  return url.href.endsWith('/') ? url.href.slice(0, -1) : url.href
}

export function legalPageHref(docsUrl: string, path: string): string {
  return `${landingOriginFromDocsUrl(docsUrl)}${path}`
}

export function legalPageLabel(t: TFunction, id: LegalPageId): string {
  switch (id) {
    case 'impressum':
      return t('layout.legal.impressum')
    case 'privacy':
      return t('layout.legal.privacy')
    case 'terms':
      return t('layout.legal.terms')
    case 'refund':
      return t('layout.legal.refund')
    case 'cookies':
      return t('layout.legal.cookies')
    case 'withdrawal':
      return t('layout.legal.withdrawal')
    case 'dpa':
      return t('layout.legal.dpa')
  }
}
