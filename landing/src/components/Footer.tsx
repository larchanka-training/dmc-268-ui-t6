import { BRAND_NAME } from '../brand'
import { buildGitHubAppUrl } from '../lib/agentInstruction'
import { Logo } from './Logo'
import { cx } from '../lib/cx'
import styles from './Footer.module.css'

export function Footer() {
  const githubAppUrl = buildGitHubAppUrl(import.meta.env.VITE_GITHUB_APP_SLUG)

  return (
    <footer className={styles.footer}>
      <div className={cx('container', styles.inner)}>
        <a href="#top" className={styles.brand} aria-label={`${BRAND_NAME}, back to top`}>
          <Logo size={18} />
          <span>{BRAND_NAME}</span>
        </a>
        <div className={styles.meta}>
          {githubAppUrl !== null && (
            <a href={githubAppUrl} target="_blank" rel="noreferrer" className={styles.link}>
              GitHub App
            </a>
          )}
          <p className={styles.copy}>
            © {new Date().getFullYear()} {BRAND_NAME}
          </p>
        </div>
      </div>
    </footer>
  )
}
