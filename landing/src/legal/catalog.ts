export const LEGAL_PAGES = [
  { id: 'impressum', path: '/legal/impressum', title: 'Impressum' },
  { id: 'privacy', path: '/legal/privacy', title: 'Privacy Policy' },
  { id: 'terms', path: '/legal/terms', title: 'Terms of Service' },
  { id: 'refund', path: '/legal/refund', title: 'Refund & Cancellation Policy' },
  { id: 'cookies', path: '/legal/cookies', title: 'Cookie Policy' },
  { id: 'withdrawal', path: '/legal/withdrawal', title: 'Right of withdrawal' },
  { id: 'dpa', path: '/legal/dpa', title: 'Data processing agreement' },
] as const

export type LegalPageId = (typeof LEGAL_PAGES)[number]['id']

/** A legal page id for a direct visit, or null for the marketing page. */
export function legalPageFromPath(pathname: string): LegalPageId | null {
  const path = pathname.replace(/\/+$/, '') || '/'
  for (const page of LEGAL_PAGES) {
    if (page.path === path) return page.id
  }
  return null
}

export function legalPageTitle(id: LegalPageId): string {
  const page = LEGAL_PAGES.find((item) => item.id === id)
  if (!page) return 'Legal'
  return page.title
}

export function legalPagePath(id: LegalPageId): string {
  const page = LEGAL_PAGES.find((item) => item.id === id)
  if (!page) {
    throw new Error(`Unknown legal page: ${id}`)
  }
  return page.path
}
