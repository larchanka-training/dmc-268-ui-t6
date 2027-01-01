export const appName = 'Reviewer'
/**
 * URL prefix of the whole site (next.config.mjs basePath, served at <landing host>/docs). Next.js
 * adds it to <Link> and its assets; plain URLs (an <img> src, metadata icons, the search API)
 * take it from here.
 */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

/** Page URLs inside the site: the Introduction is the site root, at the base path itself. */
export const docsRoute = '/'

/**
 * Dashboard address. Same default as landing/src/lib/appUrl.ts (DEFAULT_APP_URL);
 * set NEXT_PUBLIC_APP_URL at build time to point the docs at another environment.
 */
const appUrlFromBuild = process.env.NEXT_PUBLIC_APP_URL
// An empty build arg (the Dockerfile ARG without a value) falls back to staging too.
export const appUrl =
  appUrlFromBuild !== undefined && appUrlFromBuild !== ''
    ? appUrlFromBuild
    : 'https://staging-ui.dmc268-t6.axyi.ru'

// SYNC: keep slug validation in sync with landing/src/lib/agentInstruction.ts.
const GITHUB_APP_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Build the public GitHub App page URL for a valid slug, or null when unset or invalid. */
export function parseGitHubAppUrl(slug: string | undefined): string | null {
  if (slug === undefined || !GITHUB_APP_SLUG_RE.test(slug)) {
    return null
  }
  return `https://github.com/apps/${slug}`
}

/**
 * Public GitHub App page URL (not `/installations/new`). Set NEXT_PUBLIC_GITHUB_APP_SLUG at build
 * time (ci-cd.yml passes vars.VITE_GITHUB_APP_SLUG).
 */
export const githubAppUrl = parseGitHubAppUrl(process.env.NEXT_PUBLIC_GITHUB_APP_SLUG)
