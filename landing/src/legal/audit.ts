/**
 * Browser storage this product actually uses (ui repo, November 2026).
 * A cookie banner is added only when a non-essential cookie appears.
 */
export interface StorageEntry {
  name: string
  kind: 'cookie' | 'local' | 'session' | 'memory'
  essential: boolean
  purpose: string
  lifetime: string
}

export const STORAGE_AUDIT: readonly StorageEntry[] = [
  {
    name: 'refresh_token',
    kind: 'cookie',
    essential: true,
    purpose:
      'Keeps the sign-in session. HttpOnly, Secure, SameSite=Strict, Path=/api/auth. The access token is not in this cookie.',
    lifetime:
      'Rotated on each refresh. The family ends 30 days after sign-in, or sooner on sign-out.',
  },
  {
    name: 'access token',
    kind: 'memory',
    essential: true,
    purpose:
      'Bearer token for API calls. It lives in page memory, not in a cookie or in web storage.',
    lifetime: 'About 15 minutes.',
  },
  {
    name: 'dmc_language',
    kind: 'local',
    essential: true,
    purpose: 'The interface language you chose.',
    lifetime: 'Until you clear site data.',
  },
  {
    name: 'dmc_theme_mode',
    kind: 'local',
    essential: true,
    purpose: 'The theme you chose (system, light or dark).',
    lifetime: 'Until you clear site data.',
  },
  {
    name: 'dmc_current_workspace',
    kind: 'local',
    essential: true,
    purpose: 'Which workspace is selected in the dashboard.',
    lifetime: 'Until you clear site data.',
  },
  {
    name: 'dmc_onboarding_<userId>_dismissed',
    kind: 'local',
    essential: true,
    purpose: 'Remembers that you closed the onboarding checklist.',
    lifetime: 'Until you clear site data.',
  },
  {
    name: 'dmc_auth_oauth_state',
    kind: 'session',
    essential: true,
    purpose: 'CSRF state for the GitHub sign-in redirect.',
    lifetime: 'This tab, until sign-in finishes.',
  },
  {
    name: 'dmc_auth_return_to',
    kind: 'session',
    essential: true,
    purpose: 'The dashboard path to open after sign-in.',
    lifetime: 'This tab, until sign-in finishes.',
  },
  {
    name: 'dmc_auth_access_refresh',
    kind: 'session',
    essential: true,
    purpose: 'Marks a GitHub redirect that only refreshes repository access.',
    lifetime: 'This tab, until that redirect finishes.',
  },
]

export interface Subprocessor {
  name: string
  role: string
  data: string
}

/**
 * Parties the running system actually calls (api INFRASTRUCTURE.md, SECRETS.md,
 * SYSTEM_DESIGN §6.5 and §10). Hetzner Cloud is a documented alternative and
 * is not the host this deployment uses.
 */
export const SUBPROCESSORS: readonly Subprocessor[] = [
  {
    name: 'GitHub',
    role: 'Sign-in, repository access, pull requests and webhooks.',
    data: 'GitHub numeric id, login, name and avatar URL; repository metadata; pull request diffs and file contents needed for a review.',
  },
  {
    name: 'Bitbucket Cloud (Atlassian)',
    role: 'Repository access, pull requests and webhooks, when the workspace connects Bitbucket.',
    data: 'Pull request diffs, file contents and comments needed for a review.',
  },
  {
    name: 'GitLab',
    role: 'Repository access, merge requests and webhooks, when the workspace connects GitLab.',
    data: 'Merge request diffs, file contents and comments needed for a review.',
  },
  {
    name: 'Stripe',
    role: 'Payments, tax, invoices and saved cards. Card numbers are entered on Stripe, not on our pages.',
    data: 'Billing name, address, email, tax id if you enter one, payment status and amount, and a card reference (not the full card number).',
  },
  {
    name: 'EUrouter (api.eurouter.ai)',
    role: 'The LLM gateway endpoint configured for the known models (mistral-small-4, mistral-small-3.2-24b, and the verifier when it uses the same endpoint).',
    data: 'The pull request diff, nearby code, rules text and pull request metadata sent so the model can write the review. A self-hosted model is the operator’s own server, not an extra processor of this demo.',
  },
  {
    name: 'Course virtual private server',
    role: 'Hosts the service (Debian, Caddy edge proxy). PostgreSQL, Redis and RabbitMQ run on that same server under our control.',
    data: 'The account, review and billing records the product stores. Hetzner Cloud is not this host.',
  },
]
