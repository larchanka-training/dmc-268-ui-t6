import { makeDuoActions } from '../../entities/run/lib/duoActions.fixture'
import type { RunAction, RunSession } from '../../entities/run'
import { fromPatch } from '../../entities/diff'
import type { FileDiff, RawFileDiff } from '../../entities/diff'
import type { ReviewComment } from '../../entities/review'
import { disabledRagIndex, type Repository } from '../../entities/repository'
import type { User } from '../../entities/user'
import { SAMPLE_PATCH_A, SAMPLE_PATCHES } from '../../shared/fixtures/sample.patch'

export const MOCK_NOW = '2026-09-18T12:00:00.000Z'

const REPO = 'larchanka-training/dmc-268-ui-t6'

function pullRequestUrl(number: number): string {
  return `https://github.com/${REPO}/pull/${String(number)}`
}

/** A run the API always returns: no known actor, no usage events. */
const noActor = {
  triggeredBy: null as string | null,
  usage: { tokensIn: 0, tokensOut: 0, costUsd: 0 },
}

const QUEUED_ID = '11111111-1111-4111-8111-000000000001'
const RUNNING_ID = '11111111-1111-4111-8111-000000000002'
const PUBLISHING_ID = '11111111-1111-4111-8111-000000000003'
const COMPLETED_ID = '11111111-1111-4111-8111-000000000004'
const FAILED_ID = '11111111-1111-4111-8111-000000000005'
const CANCELLED_ID = '11111111-1111-4111-8111-000000000006'
const SKIPPED_ID = '11111111-1111-4111-8111-000000000007'
const SUMMARY_ONLY_ID = '11111111-1111-4111-8111-000000000008'

export const mockRunSessions: RunSession[] = [
  {
    provider: 'github',
    id: QUEUED_ID,
    engine: 'fast',
    model: null,
    status: 'queued',
    startedAt: null,
    finishedAt: null,
    attempt: 1,
    cancelRequested: false,
    trigger: 'rerun',
    createdAt: '2026-09-18T11:58:00.000Z',
    summaryOnly: false,
    pullRequest: {
      provider: 'github',
      repo: REPO,
      number: 31,
      title: 'feat: add login flow',
      url: pullRequestUrl(31),
      headSha: 'aaaa1111aaaa1111aaaa1111aaaa1111aaaa1111',
    },
    actionCount: 0,
    errorCode: null,
    ...noActor,
  },
  {
    provider: 'github',
    id: RUNNING_ID,
    engine: 'deep',
    model: 'claude-sonnet-5',
    status: 'running',
    startedAt: '2026-09-18T11:20:00.000Z',
    finishedAt: null,
    attempt: 1,
    cancelRequested: false,
    trigger: 'webhook',
    createdAt: '2026-09-18T11:19:00.000Z',
    summaryOnly: false,
    pullRequest: {
      provider: 'github',
      repo: REPO,
      number: 32,
      title: 'feat: refactor diff viewer',
      url: pullRequestUrl(32),
      headSha: 'bbbb2222bbbb2222bbbb2222bbbb2222bbbb2222',
    },
    actionCount: 12,
    errorCode: null,
    ...noActor,
  },
  {
    provider: 'github',
    id: PUBLISHING_ID,
    engine: 'deep',
    model: 'claude-sonnet-5',
    status: 'publishing',
    startedAt: '2026-09-18T11:56:00.000Z',
    finishedAt: null,
    attempt: 1,
    cancelRequested: false,
    trigger: 'webhook',
    createdAt: '2026-09-18T11:55:00.000Z',
    summaryOnly: false,
    pullRequest: {
      provider: 'github',
      repo: REPO,
      number: 33,
      title: 'feat: publish review results',
      url: pullRequestUrl(33),
      headSha: 'cccc3333cccc3333cccc3333cccc3333cccc3333',
    },
    actionCount: 33,
    errorCode: null,
    ...noActor,
  },
  {
    provider: 'github',
    id: COMPLETED_ID,
    engine: 'deep',
    model: 'claude-sonnet-5',
    status: 'succeeded',
    startedAt: '2026-09-18T11:50:00.000Z',
    finishedAt: '2026-09-18T11:55:12.000Z',
    attempt: 1,
    cancelRequested: false,
    trigger: 'webhook',
    createdAt: '2026-09-18T11:49:00.000Z',
    summaryOnly: false,
    pullRequest: {
      provider: 'github',
      repo: REPO,
      number: 34,
      title: 'feat: frontend architecture skeleton',
      url: pullRequestUrl(34),
      headSha: 'abcdef1234567890abcdef1234567890abcdef12',
      author: 'AndrewBlinets',
      headRef: 'feat/57-pr-review-screen',
      baseRef: 'main',
    },
    actionCount: 34,
    errorCode: null,
    triggeredBy: 'octocat',
    usage: { tokensIn: 1200, tokensOut: 340, costUsd: 1.25 },
  },
  {
    provider: 'github',
    id: FAILED_ID,
    engine: 'deep',
    model: 'claude-sonnet-5',
    status: 'failed',
    startedAt: '2026-09-18T10:30:00.000Z',
    finishedAt: '2026-09-18T10:45:00.000Z',
    attempt: 3,
    cancelRequested: false,
    trigger: 'webhook',
    createdAt: '2026-09-18T10:29:00.000Z',
    summaryOnly: false,
    pullRequest: {
      provider: 'github',
      repo: REPO,
      number: 35,
      title: 'feat: add timeout handling',
      url: pullRequestUrl(35),
      headSha: 'dddd5555dddd5555dddd5555dddd5555dddd5555',
    },
    actionCount: 8,
    errorCode: 'llm_timeout',
    ...noActor,
  },
  {
    provider: 'github',
    id: CANCELLED_ID,
    engine: 'fast',
    model: 'claude-sonnet-5',
    status: 'cancelled',
    startedAt: '2026-09-18T09:00:00.000Z',
    finishedAt: '2026-09-18T09:10:00.000Z',
    attempt: 1,
    cancelRequested: true,
    trigger: 'webhook',
    createdAt: '2026-09-18T08:59:00.000Z',
    summaryOnly: false,
    pullRequest: {
      provider: 'github',
      repo: REPO,
      number: 36,
      title: 'feat: experimental caching layer',
      url: pullRequestUrl(36),
      headSha: 'eeee6666eeee6666eeee6666eeee6666eeee6666',
    },
    actionCount: 5,
    errorCode: null,
    triggeredBy: null,
    usage: { tokensIn: 0, tokensOut: 0, costUsd: 0 },
  },
  {
    provider: 'github',
    id: SKIPPED_ID,
    engine: 'fast',
    model: null,
    status: 'skipped',
    startedAt: '2026-09-18T08:00:00.000Z',
    finishedAt: '2026-09-18T08:00:00.000Z',
    attempt: 1,
    cancelRequested: false,
    trigger: 'webhook',
    createdAt: '2026-09-18T07:59:00.000Z',
    summaryOnly: false,
    pullRequest: {
      provider: 'github',
      repo: REPO,
      number: 37,
      title: 'feat: housekeeping pass',
      url: pullRequestUrl(37),
      headSha: 'ffff7777ffff7777ffff7777ffff7777ffff7777',
    },
    actionCount: 1,
    errorCode: 'no_changes',
    ...noActor,
  },
]

export const mockSummaryOnlyRun: RunSession = {
  provider: 'github',
  id: SUMMARY_ONLY_ID,
  engine: 'deep',
  model: 'claude-sonnet-5',
  status: 'succeeded',
  startedAt: '2026-09-18T07:00:00.000Z',
  finishedAt: '2026-09-18T07:20:00.000Z',
  attempt: 1,
  cancelRequested: false,
  trigger: 'webhook',
  createdAt: '2026-09-18T06:59:00.000Z',
  summaryOnly: true,
  pullRequest: {
    provider: 'github',
    repo: REPO,
    number: 38,
    title: 'feat: large cross-cutting refactor',
    url: pullRequestUrl(38),
    headSha: 'aaaa8888aaaa8888aaaa8888aaaa8888aaaa8888',
  },
  actionCount: 20,
  errorCode: null,
  ...noActor,
}

export const mockSummaryOnlyDiff: RawFileDiff[] = [
  { filename: 'src/big-one.ts', patch: null },
  { filename: 'src/big-two.ts', patch: null },
  { filename: 'src/big-three.ts', patch: null },
  SAMPLE_PATCH_A,
]

export const mockFileDiffs: FileDiff[] = SAMPLE_PATCHES.map(fromPatch)

export const mockReviewComments: ReviewComment[] = [
  {
    id: '22222222-2222-4222-8222-000000000001',
    file: 'src/a.ts',
    oldLine: null,
    newLine: 2,
    endLine: null,
    body: 'This magic number should be extracted into a named constant for clarity.',
    ruleName: 'no-magic-numbers',
    severity: 'medium',
    category: 'readability',
    title: 'Magic number replaced a named line',
    createdAt: '2026-09-18T11:55:00.000Z',
  },
  {
    id: '22222222-2222-4222-8222-000000000002',
    file: 'src/a.ts',
    oldLine: 3,
    newLine: 4,
    endLine: 5,
    body: 'The renamed variable correctly reflects its updated purpose.',
    ruleName: null,
    severity: 'info',
    category: 'correctness',
    title: 'Variable rename looks correct',
    createdAt: '2026-09-18T11:55:05.000Z',
  },
  {
    id: '22222222-2222-4222-8222-000000000003',
    file: 'README.md',
    oldLine: null,
    newLine: 2,
    endLine: null,
    body: 'Consider matching the tone of the rest of the documentation.',
    ruleName: 'docs-tone',
    severity: 'low',
    category: 'readability',
    title: 'Docs tone inconsistency',
    createdAt: '2026-09-18T11:55:10.000Z',
  },
]

export const mockRunActions: RunAction[] = makeDuoActions(COMPLETED_ID)

export const mockCurrentUser: User = {
  id: 114473628,
  login: 'skvertl',
  name: 'Denis Skvertl',
  avatarUrl: 'https://avatars.githubusercontent.com/u/114473628?v=4',
}

export const mockRepositories: Repository[] = [
  {
    provider: 'github',
    id: '22222222-2222-4222-8222-000000000001',
    fullName: 'larchanka-training/dmc-268-ui-t6',
    url: 'https://github.com/larchanka-training/dmc-268-ui-t6',
    defaultBranch: 'main',
    enabled: true,
    defaultEngine: 'fast',
    waitForCi: 'auto',
    maxComments: 10,
    reviewEvent: 'COMMENT',
    branchFilter: ['main', 'release/*'],
    skipTitleKeywords: ['WIP:', '[skip review]'],
    severityThreshold: 'all',
    installationAvailable: true,
    ragEnabled: true,
    ragIndex: {
      status: 'ready',
      indexedCommitSha: '4f1c2e9a7b3d5e6f8091a2b3c4d5e6f708192a3b',
      indexedAt: '2026-09-18T11:40:00.000Z',
      fileCount: 214,
      symbolCount: 3187,
      lastErrorCode: null,
    },
  },
  {
    provider: 'github',
    id: '22222222-2222-4222-8222-000000000002',
    fullName: 'larchanka-training/dmc-268-api-t6',
    url: 'https://github.com/larchanka-training/dmc-268-api-t6',
    defaultBranch: 'main',
    enabled: true,
    defaultEngine: 'fast',
    waitForCi: 'always',
    maxComments: 8,
    reviewEvent: 'REQUEST_CHANGES',
    branchFilter: [],
    skipTitleKeywords: [],
    severityThreshold: 'critical',
    installationAvailable: true,
    // The last build hit a limit: no index is published, so the publication fields are empty.
    ragEnabled: true,
    ragIndex: {
      status: 'failed',
      indexedCommitSha: null,
      indexedAt: null,
      fileCount: 0,
      symbolCount: 0,
      lastErrorCode: 'limit_exceeded:symbols',
    },
  },
  {
    provider: 'github',
    // The App lost access while auto-review stays on: `enabled` is the stored preference, which the
    // mock transport serves as `enabled: false` (effective value, api #156), like the real api.
    id: '22222222-2222-4222-8222-000000000003',
    fullName: 'larchanka-training/dmc-268-infra-t6',
    url: 'https://github.com/larchanka-training/dmc-268-infra-t6',
    defaultBranch: 'master',
    enabled: true,
    defaultEngine: 'fast',
    waitForCi: 'never',
    maxComments: 5,
    reviewEvent: 'COMMENT',
    branchFilter: [],
    skipTitleKeywords: [],
    severityThreshold: 'warning',
    installationAvailable: false,
    // Stored like `enabled`: the mock transport serves `ragEnabled: false` and a disabled index
    // here (api#145), whatever is stored.
    ragEnabled: true,
    ragIndex: {
      status: 'stale',
      indexedCommitSha: '9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b3a291807',
      indexedAt: '2026-09-17T08:15:00.000Z',
      fileCount: 96,
      symbolCount: 1240,
      lastErrorCode: null,
    },
  },
  {
    provider: 'github',
    // No .review/rules.md here: the repository the `missing` rules status is shown for.
    id: '22222222-2222-4222-8222-000000000004',
    fullName: 'larchanka-training/dmc-268-docs-t6',
    url: 'https://github.com/larchanka-training/dmc-268-docs-t6',
    defaultBranch: 'main',
    enabled: true,
    defaultEngine: 'fast',
    waitForCi: 'auto',
    maxComments: 10,
    reviewEvent: 'APPROVE',
    branchFilter: [],
    skipTitleKeywords: [],
    severityThreshold: 'all',
    installationAvailable: true,
    ragEnabled: false,
    ragIndex: disabledRagIndex,
  },
]
