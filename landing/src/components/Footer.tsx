import { BRAND_NAME } from '../brand'
import { LEGAL_PAGES } from '../legal/catalog'
import { homeHref } from '../lib/navHref'
import { Logo } from './Logo'
import { cx } from '../lib/cx'
import styles from './Footer.module.css'

export function Footer() {
  const home = homeHref(window.location.pathname)

  return (
    <footer className={styles.footer}>
      <div className={cx('container', styles.inner)}>
        <a
          href={home}
          className={styles.brand}
          aria-label={home === '#top' ? `${BRAND_NAME}, back to top` : `${BRAND_NAME} home`}
        >
          <Logo size={18} />
          <span>{BRAND_NAME}</span>
        </a>
        <nav aria-label="Legal" className={styles.legal}>
          {LEGAL_PAGES.map((page) => (
            <a key={page.id} href={page.path}>
              {page.title}
            </a>
          ))}
        </nav>
        <p className={styles.copy}>
          © {new Date().getFullYear()} {BRAND_NAME}
        </p>
      </div>
    </footer>
  )
}
