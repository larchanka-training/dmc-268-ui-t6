import styles from './legal-footer.module.css'

/** Same paths as landing/src/legal/catalog.ts. Root-relative: the docs share the landing host. */
const LEGAL_LINKS = [
  ['Impressum', '/legal/impressum'],
  ['Privacy Policy', '/legal/privacy'],
  ['Terms of Service', '/legal/terms'],
  ['Refund & Cancellation', '/legal/refund'],
  ['Cookie Policy', '/legal/cookies'],
  ['Right of withdrawal', '/legal/withdrawal'],
  ['Data processing agreement', '/legal/dpa'],
] as const

export function LegalFooter() {
  return (
    <footer className={styles.footer}>
      <nav aria-label="Legal">
        {LEGAL_LINKS.map(([label, href]) => (
          <a key={href} href={href}>
            {label}
          </a>
        ))}
      </nav>
    </footer>
  )
}
