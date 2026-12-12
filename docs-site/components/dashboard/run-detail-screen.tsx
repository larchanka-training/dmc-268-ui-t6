'use client'

/*
 * A finished run, after src/pages/runs/RunDetailPage.tsx, src/widgets/run-inspector and
 * src/widgets/diff-viewer. The diff is rendered with DiffViewer from src/widgets/diff-viewer.
 */
import type { ReactNode } from 'react'
import { Breadcrumb, Button, Card, Collapse, Flex, Form, Input, Select, Typography } from 'antd'
import { RightOutlined, SearchOutlined } from '@ant-design/icons'
import type { FileDiff } from '../../../src/entities/diff/model/schemas'
import type { FindingView } from '../../../src/entities/review/model/schemas'
import { DiffViewer } from '../../../src/widgets/diff-viewer/ui/DiffViewer'
import {
  BlockHeading,
  CodeBlock,
  cx,
  PageHeader,
  ProgressSteps,
  Tag,
  TraceTree,
} from '../../../src/shared/ui'
import pageStyles from '../../../src/pages/runs/RunDetailPage.module.css'
import inspectorStyles from '../../../src/widgets/run-inspector/ui/RunInspector.module.css'
import headerStyles from '../../../src/widgets/run-inspector/ui/RunHeader.module.css'
import treeStyles from '../../../src/widgets/run-inspector/ui/ActionTree.module.css'
import filterStyles from '../../../src/features/finding-filters/ui/FindingFiltersBar.module.css'
import { AppShell } from './app-shell'

const { Text } = Typography

const FILE_DIFF: FileDiff = {
  filename: 'src/api/users.ts',
  hasPatch: true,
  chunks: [
    {
      header: '@@ -10,6 +10,8 @@ export const router = Router()',
      lines: [
        { type: 'context', oldLine: 10, newLine: 10, content: '' },
        {
          type: 'context',
          oldLine: 11,
          newLine: 11,
          content: "router.get('/users/:id', async (req, res) => {",
        },
        { type: 'context', oldLine: 12, newLine: 12, content: '  const id = req.params.id' },
        {
          type: 'removed',
          oldLine: 13,
          newLine: null,
          content: '  const user = await db.users.find(id)',
        },
        {
          type: 'added',
          oldLine: null,
          newLine: 13,
          content: '  const sql = `SELECT * FROM users WHERE id = ${id}`',
        },
        {
          type: 'added',
          oldLine: null,
          newLine: 14,
          content: '  const rows = await db.query(sql)',
        },
        { type: 'added', oldLine: null, newLine: 15, content: '  const user = rows[0]' },
        { type: 'context', oldLine: 14, newLine: 16, content: '  res.json(user)' },
        { type: 'context', oldLine: 15, newLine: 17, content: '})' },
      ],
    },
  ],
}

const FINDINGS: FindingView[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    file: 'src/api/users.ts',
    oldLine: null,
    newLine: 13,
    endLine: null,
    side: 'RIGHT',
    severity: 'high',
    category: 'security',
    title: 'SQL injection through string interpolation',
    body: 'Pass query parameters via bindings instead of template string interpolation.',
    suggestion: null,
    confidence: 0.96,
    ruleName: null,
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    file: 'src/api/users.ts',
    oldLine: null,
    newLine: 15,
    endLine: null,
    side: 'RIGHT',
    severity: 'medium',
    category: 'correctness',
    title: 'Unknown id returns 200 with an empty body',
    body: 'Return 404 when no matching user row is found.',
    suggestion: null,
    confidence: 0.88,
    ruleName: null,
  },
]

// The steps a published fast run writes to its log, in that order (api process_run.py,
// review_context_stage.py, llm_call_trace.py, run_repository.py for llm.review_output and
// review.postprocess, publish_run_review.py).
const ACTIONS: readonly (readonly [tool: string, time: string])[] = [
  ['policy.load', '<1 s'],
  ['vcs.fetch_diff', '1 s'],
  ['context.build', '<1 s'],
  ['llm.call', '19 s'],
  ['llm.review_output', '<1 s'],
  ['review.postprocess', '<1 s'],
  ['github.publish_review', '2 s'],
]
const SELECTED = 1
const TREE_DATA = ACTIONS.map(([tool, time], index) => ({
  key: `action-${String(index)}`,
  title: `#${String(index)} ${tool} (${time})`,
  isLeaf: true,
}))

function Meta({ items }: { items: { label: string; value: ReactNode; wide?: boolean }[] }) {
  return (
    <dl className={headerStyles.metadata}>
      {items.map((item) => (
        <div className={cx(headerStyles.item, item.wide && headerStyles.wide)} key={item.label}>
          <dt className={headerStyles.label}>{item.label}</dt>
          <dd className={headerStyles.value}>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function RunDetailScreen() {
  return (
    <AppShell active="/runs">
      <div className={pageStyles.page}>
        <Breadcrumb
          items={[{ title: <a href="#">Runs</a> }, { title: 'PR #142' }]}
          separator={<RightOutlined />}
        />
        <PageHeader
          actions={<Button type="primary">Restart</Button>}
          description="feat: add user lookup endpoint"
          title="Run for PR #142"
        />
        <section className={inspectorStyles.root}>
          <Card>
            <Meta
              items={[
                { label: 'Repository', value: 'acme/api' },
                { label: 'Provider', value: 'GitHub' },
                { label: 'PR', value: <a href="#">#142 feat: add user lookup endpoint</a> },
                { label: 'Commit', value: <code className={headerStyles.commit}>5d6e7f8</code> },
                { label: 'Author', value: 'maria' },
                { label: 'Branches', value: 'feat/user-lookup → main' },
                { label: 'Engine', value: 'fast' },
                { label: 'Model', value: 'mistral-small-4' },
                {
                  label: 'Status',
                  value: (
                    <Flex gap={6} wrap>
                      <Tag tone="success">succeeded</Tag>
                      <Tag tone="danger" variant="solid">
                        Blocking
                      </Tag>
                    </Flex>
                  ),
                },
                {
                  label: 'Findings',
                  wide: true,
                  value: (
                    <Flex gap={4} wrap>
                      <Tag variant="outline">critical: 0</Tag>
                      <Tag variant="outline">high: 1</Tag>
                      <Tag variant="outline">medium: 1</Tag>
                      <Tag variant="outline">low: 0</Tag>
                      <Tag variant="outline">info: 0</Tag>
                    </Flex>
                  ),
                },
                { label: 'Created', value: '2026-10-20 11:49:00' },
                { label: 'Started', value: '2026-10-20 11:50:00' },
                { label: 'Duration', value: '24 s' },
                { label: 'Attempt', value: '1' },
                { label: 'Actions', value: '7' },
                { label: 'Reason', value: '—' },
              ]}
            />
          </Card>
          <ProgressSteps
            steps={[
              { key: 'context', title: 'Collecting context', state: 'finish' },
              { key: 'analysis', title: 'Model analysis', state: 'finish' },
              { key: 'publish', title: 'Publishing', state: 'finish' },
            ]}
          />
          <div className={inspectorStyles.columns}>
            <section className={inspectorStyles.trace}>
              <BlockHeading className={inspectorStyles.label} level={2}>
                Review session
              </BlockHeading>
              <div className={treeStyles.root}>
                <TraceTree selectedKeys={[`action-${String(SELECTED)}`]} treeData={TREE_DATA} />
                <Collapse
                  defaultActiveKey={['request', 'response']}
                  items={[
                    {
                      key: 'request',
                      label: 'request',
                      children: (
                        <CodeBlock>
                          {
                            '{\n  "pr_number": 142,\n  "head_sha": "5d6e7f8",\n  "base_sha": "1a2b3c4"\n}'
                          }
                        </CodeBlock>
                      ),
                    },
                    {
                      key: 'response',
                      label: 'response',
                      children: (
                        <CodeBlock>
                          {
                            '{\n  "files": [\n    {\n      "filename": "src/api/users.ts",\n      "status": "modified",\n      "additions": 3,\n      "deletions": 1,\n      "too_large": false\n    }\n  ]\n}'
                          }
                        </CodeBlock>
                      ),
                    },
                  ]}
                />
              </div>
            </section>
            <section className={pageStyles.diff}>
              <BlockHeading level={2}>Diff and findings</BlockHeading>
              <Form className={filterStyles.bar} layout="inline">
                <Form.Item className={filterStyles.files} label="Files">
                  <Select mode="multiple" placeholder="All files" />
                </Form.Item>
                <Form.Item className={filterStyles.severity} label="Severity">
                  <Select mode="multiple" placeholder="All levels" />
                </Form.Item>
                <Form.Item className={filterStyles.search} label="Search">
                  <Input placeholder="Text, rule" prefix={<SearchOutlined />} />
                </Form.Item>
                <Flex align="center" className={filterStyles.summary} gap="small">
                  <Text type="secondary">Showing 2 of 2 findings</Text>
                  <Button disabled>Reset filters</Button>
                </Flex>
              </Form>
              <DiffViewer file={FILE_DIFF} findings={FINDINGS} />
            </section>
          </div>
        </section>
      </div>
    </AppShell>
  )
}
