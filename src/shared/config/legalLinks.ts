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

/** The landing origin. Docs and the legal pages share that host (`docs/CICD.md` §4.2). */
export function landingOriginFromDocsUrl(docsUrl: string): string {
  return new URL(docsUrl).origin
}

export function legalPageHref(docsUrl: string, path: string): string {
  return `${landingOriginFromDocsUrl(docsUrl)}${path}`
}

const LEGAL_PAGE_LABEL_KEYS = {
  impressum: 'layout.legal.impressum',
  privacy: 'layout.legal.privacy',
  terms: 'layout.legal.terms',
  refund: 'layout.legal.refund',
  cookies: 'layout.legal.cookies',
  withdrawal: 'layout.legal.withdrawal',
  dpa: 'layout.legal.dpa',
} as const satisfies Record<LegalPageId, string>

export function legalPageLabel(t: TFunction, id: LegalPageId): string {
  return t(LEGAL_PAGE_LABEL_KEYS[id])
}
