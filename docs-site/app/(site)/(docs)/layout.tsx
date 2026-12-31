import type { ReactNode } from 'react'
import { source } from '@/lib/source'
import { DocsLayout } from 'fumadocs-ui/layouts/docs'
import { baseOptions } from '@/lib/layout.shared'
import { SiteHeader } from '@/components/site-header'
import { LegalFooter } from '@/components/legal-footer'

export default function Layout({ children }: { children: ReactNode }) {
  const base = baseOptions()
  return (
    <DocsLayout
      tree={source.getPageTree()}
      {...base}
      // The site header replaces the Fumadocs phone header, so the sidebar button sits in it.
      nav={{ ...base.nav, component: <SiteHeader menu /> }}
      // The docs sit in a centered container, so the sidebar is always shown.
      sidebar={{ collapsible: false }}
    >
      <>
        {children}
        <LegalFooter />
      </>
    </DocsLayout>
  )
}
