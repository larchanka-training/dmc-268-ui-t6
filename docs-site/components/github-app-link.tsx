import type { ReactNode } from 'react'
import { githubAppUrl } from '@/lib/shared'

/**
 * Link to the public GitHub App page (not `/installations/new`).
 * Renders plain text when NEXT_PUBLIC_GITHUB_APP_SLUG is unset or invalid at build time.
 */
export function GitHubAppLink({ children }: { children?: ReactNode }) {
  const label = children ?? 'GitHub App page'
  if (githubAppUrl === null) {
    return <>{label}</>
  }
  return (
    <a href={githubAppUrl} target="_blank" rel="noreferrer">
      {label}
    </a>
  )
}
