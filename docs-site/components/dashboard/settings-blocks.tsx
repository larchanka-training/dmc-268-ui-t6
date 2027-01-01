'use client'

/*
 * Blocks of the repository settings page, composed directly from src/features/repository-settings
 * and src/widgets/repository-rules with static props. Each block renders on /mockups/settings-*.
 */
import { Form, Input, InputNumber, Radio, Select, Typography } from 'antd'
import type { RulesStatus } from '../../../src/entities/repository'
import { SEVERITY_THRESHOLD_OPTIONS } from '../../../src/features/repository-settings/lib/severityThreshold'
import { AutoReviewSwitch } from '../../../src/features/repository-settings/ui/AutoReviewSwitch'
import { RagSection } from '../../../src/features/repository-settings/ui/RagSection'
import { BlockHeading, cx } from '../../../src/shared/ui'
import { RulesStatusDetails } from '../../../src/widgets/repository-rules/ui/RulesStatusDetails'
import formStyles from '../../../src/features/repository-settings/ui/RepositorySettingsForm.module.css'
import rulesStyles from '../../../src/widgets/repository-rules/ui/RulesStatusPanel.module.css'
import blockStyles from './settings-blocks.module.css'

const { Text } = Typography

const RULES = `# Review rules: acme/api

We check **security** and the API contract, not the formatting.

- Every handler validates its input.
- Database access goes through the repository layer.

\`\`\`review-ignore
dist/**
**/*.snap
pnpm-lock.yaml
\`\`\``

const THRESHOLD_LABELS: Record<'all' | 'warning' | 'critical', string> = {
  all: 'All',
  warning: 'Warn & Crit',
  critical: 'Only Critical',
}

/** The last item of a snippet keeps no bottom margin, so the frame ends at the content. */
const LAST = { marginBottom: 0 }

async function noopAsync(): Promise<void> {
  return Promise.resolve()
}
function noop(): void {
  return undefined
}
function noopDescribe(): string {
  return ''
}
const RETRY_REF = { current: null }

const MOCK_RULES_STATUS: RulesStatus = {
  status: 'present',
  branch: 'main',
  path: '.review/rules.md',
  sha: '3fa1c0d000000000000000000000000000000000',
  checkedAt: '2026-10-20T12:00:00Z',
  text: RULES,
  ignoreMasks: ['dist/**', '**/*.snap', 'pnpm-lock.yaml'],
  diagnostics: [],
}

export function AutoReviewBlock() {
  return (
    <AutoReviewSwitch
      describeError={noopDescribe}
      enabled
      installationAvailable
      onChange={noopAsync}
      provider="github"
    />
  )
}

export function RagBlock() {
  return (
    <RagSection
      describeError={noopDescribe}
      installationAvailable
      onChange={noopAsync}
      polling="idle"
      provider="github"
      ragEnabled
      ragIndex={{
        status: 'ready',
        indexedCommitSha: '4f1c2e9000000000000000000000000000000000',
        indexedAt: '2026-10-20T11:40:00Z',
        fileCount: 42,
        symbolCount: 310,
        lastErrorCode: null,
      }}
    />
  )
}

export function ReviewOptionsBlock() {
  return (
    <Form
      className={formStyles.form}
      initialValues={{ waitForCi: 'auto', maxComments: 5, reviewEvent: 'REQUEST_CHANGES' }}
      layout="vertical"
    >
      <Form.Item label="CI waiting" name="waitForCi" rules={[{ required: true }]}>
        <Select
          options={[{ value: 'auto', label: 'Auto (wait for CI when the commit has checks)' }]}
        />
      </Form.Item>
      <Form.Item label="Comment limit (1..10)" name="maxComments" rules={[{ required: true }]}>
        <InputNumber className={formStyles.fullWidth} />
      </Form.Item>
      <Form.Item label="Verdict" name="reviewEvent" rules={[{ required: true }]} style={LAST}>
        <Select
          options={[{ value: 'REQUEST_CHANGES', label: 'Request changes (when blocking)' }]}
        />
      </Form.Item>
    </Form>
  )
}

export function BranchesSeverityBlock() {
  return (
    <Form
      className={formStyles.form}
      initialValues={{ branchFilter: 'main\nrelease/*', severityThreshold: 'warning' }}
      layout="vertical"
    >
      <Form.Item
        extra="Masks of the pull request target branch, one per line (for example, main or release/*). Empty means all branches."
        label="Branch filter"
        name="branchFilter"
      >
        <Input.TextArea rows={4} spellCheck={false} />
      </Form.Item>
      <Form.Item
        extra="Publish findings at or above the chosen level."
        label="Severity threshold"
        name="severityThreshold"
        style={LAST}
      >
        <Radio.Group orientation="vertical">
          {SEVERITY_THRESHOLD_OPTIONS.map((option) => (
            <Radio key={option.value} value={option.value}>
              {THRESHOLD_LABELS[option.value]}{' '}
              <Text type="secondary">{`— ${option.levels.join(', ')}`}</Text>
            </Radio>
          ))}
        </Radio.Group>
      </Form.Item>
    </Form>
  )
}

export function RulesBlock() {
  return (
    <section className={cx(rulesStyles.root, blockStyles.wrap)}>
      <BlockHeading className={rulesStyles.label} level={2}>
        Review rules
      </BlockHeading>
      <RulesStatusDetails
        onRetry={noop}
        provider="github"
        retrying={false}
        retryRef={RETRY_REF}
        status={MOCK_RULES_STATUS}
      />
    </section>
  )
}
