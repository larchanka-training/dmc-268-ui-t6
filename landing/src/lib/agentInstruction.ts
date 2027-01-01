// SYNC: keep slug validation in sync with docs-site/lib/shared.ts.
const GITHUB_APP_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Build the public GitHub App page URL (not `/installations/new`) for a usable slug. */
export function buildGitHubAppUrl(appSlug: unknown): string | null {
  if (typeof appSlug !== 'string' || !GITHUB_APP_SLUG_RE.test(appSlug)) {
    return null
  }
  return `https://github.com/apps/${appSlug}`
}

/** Build the single prompt shown on the landing only for a usable GitHub App slug. */
export function buildAgentInstruction(appSlug: unknown, appUrl: string): string | null {
  const appPageUrl = buildGitHubAppUrl(appSlug)
  if (appPageUrl === null) {
    return null
  }

  const installUrl = `${appPageUrl}/installations/new`
  const guideUrl = new URL('/api/agent/instructions', appUrl).href
  return `Connect AI Code Reviewer to this GitHub repository. If needed, ask me to install its GitHub App at ${installUrl}. Then read and follow ${guideUrl}. Ask me to approve GitHub access, confirm the review settings, and select a test PR for the first review.`
}
