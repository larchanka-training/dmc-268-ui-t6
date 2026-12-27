import { describe, expect, it } from 'vitest'

import {
  RulesSimulationAcceptedSchema,
  RulesSimulationInputSchema,
  RulesSimulationSchema,
} from './rulesSimulation'

const ID = '5a5a5a5a-5a5a-4a5a-8a5a-000000000001'

const finding = {
  path: 'src/app.py',
  line: 3,
  startLine: 2,
  severity: 'high',
  category: 'security',
  title: 'SQL built from user input',
  body: 'Use a parameterized query.',
  suggestion: null,
  confidence: 0.82,
  ruleName: '.review/rules.md',
}

const succeeded = {
  id: ID,
  status: 'succeeded',
  findings: [finding],
  tokensIn: 1200,
  tokensOut: 300,
  costUsd: 0.0042,
  stopReason: null,
}

describe('RulesSimulationSchema', () => {
  it.each([
    { id: ID, status: 'queued' },
    { id: ID, status: 'running' },
    succeeded,
    { ...succeeded, findings: [] },
    { id: ID, status: 'failed', errorCode: 'deadline_exceeded', costUsd: 0 },
  ])('parses a $status simulation', (simulation) => {
    expect(RulesSimulationSchema.parse(simulation)).toEqual(simulation)
  })

  // The bodies of `RulesSimulation` in the api contract, with every field it requires.
  it.each([
    ['queued', { status: 'queued', errorCode: null, finishedAt: null, findings: null }],
    ['running', { status: 'running', errorCode: null, finishedAt: null, findings: null }],
    ['succeeded', { status: 'succeeded', errorCode: null, findings: [finding] }],
    ['failed', { status: 'failed', errorCode: 'deadline_exceeded', findings: null }],
  ])('reads a %s simulation as the api sends it', (status, body) => {
    const parsed = RulesSimulationSchema.parse({
      id: ID,
      repositoryId: ID,
      mode: 'code',
      path: 'src/app.py',
      createdAt: '2026-12-27T08:40:00Z',
      finishedAt: '2026-12-27T08:41:00Z',
      stopReason: null,
      tokensIn: 0,
      tokensOut: 0,
      costUsd: 0,
      ...body,
    })
    expect(parsed.status).toBe(status)
  })

  it.each(['all_changes_ignored', 'diff_too_large'])(
    'keeps the reason no model was asked: %s',
    (stopReason) => {
      const simulation = { ...succeeded, findings: [], stopReason }
      expect(RulesSimulationSchema.parse(simulation)).toEqual(simulation)
    },
  )

  it('keeps a finding with no rule and no start line', () => {
    const parsed = RulesSimulationSchema.parse({
      ...succeeded,
      findings: [{ ...finding, ruleName: null, startLine: null, suggestion: 'x = 1' }],
    })
    expect(parsed.status === 'succeeded' && parsed.findings[0]?.ruleName).toBeNull()
  })

  it.each([
    ['the lines of the rules text', [{ startLine: 2, endLine: 3, checkId: null }]],
    ['a default check', [{ startLine: 1, endLine: 1, checkId: 'SEC1' }]],
    ['nothing: the verifier did not run', null],
  ])('keeps the requirements a finding cites: %s', (_, requirementRefs) => {
    const simulation = { ...succeeded, findings: [{ ...finding, requirementRefs }] }
    expect(RulesSimulationSchema.parse(simulation)).toEqual(simulation)
  })

  it.each(['supported', 'contradicted', 'insufficient_context', null])(
    'keeps the verdict of the verifier: %s',
    (verification) => {
      const simulation = { ...succeeded, findings: [{ ...finding, verification }] }
      expect(RulesSimulationSchema.parse(simulation)).toEqual(simulation)
    },
  )

  it.each([
    [
      'in full',
      { path: 'a.py', language: 'python', tokens: 412, symbols: ['run'], imports: ['os'] },
    ],
    ['without what was not extracted', { path: 'a.txt', tokens: 0, language: null, symbols: null }],
    ['as nothing', null],
  ])('keeps the context the model got: %s', (_, context) => {
    const simulation = { ...succeeded, context }
    expect(RulesSimulationSchema.parse(simulation)).toEqual(simulation)
  })

  it.each([
    ['a succeeded one without findings', { ...succeeded, findings: undefined }],
    ['a confidence above 1', { ...succeeded, findings: [{ ...finding, confidence: 1.2 }] }],
    ['an unknown severity', { ...succeeded, findings: [{ ...finding, severity: 'blocker' }] }],
    ['a line below 1', { ...succeeded, findings: [{ ...finding, line: 0 }] }],
    [
      'a cited line below 1',
      {
        ...succeeded,
        findings: [{ ...finding, requirementRefs: [{ startLine: 0, endLine: 1, checkId: null }] }],
      },
    ],
    ['an unknown verdict', { ...succeeded, findings: [{ ...finding, verification: 'maybe' }] }],
    ['a context without its file', { ...succeeded, context: { tokens: 1 } }],
    ['an unknown reason of no model', { ...succeeded, findings: [], stopReason: 'busy' }],
    ['a negative cost', { ...succeeded, costUsd: -1 }],
    ['a failed one without an error code', { id: ID, status: 'failed', costUsd: 0 }],
    ['an unknown status', { id: ID, status: 'cancelled' }],
    ['an id that is not a uuid', { id: 'sim-1', status: 'queued' }],
  ])('refuses %s', (_name, simulation) => {
    expect(RulesSimulationSchema.safeParse(simulation).success).toBe(false)
  })
})

describe('RulesSimulationAcceptedSchema', () => {
  it('takes the queued answer of the POST', () => {
    expect(RulesSimulationAcceptedSchema.parse({ id: ID, status: 'queued' })).toEqual({
      id: ID,
      status: 'queued',
    })
  })

  it('refuses an answer that is not queued', () => {
    expect(RulesSimulationAcceptedSchema.safeParse({ id: ID, status: 'running' }).success).toBe(
      false,
    )
  })
})

describe('RulesSimulationInputSchema', () => {
  it('takes code or a diff, a path, the content and the rules text, which may be empty', () => {
    const input = { mode: 'diff', path: '', content: '@@ -1 +1 @@\n-a\n+b', rulesMd: '' }
    expect(RulesSimulationInputSchema.parse(input)).toEqual(input)
  })

  it('refuses another mode', () => {
    expect(
      RulesSimulationInputSchema.safeParse({ mode: 'file', path: 'a', content: 'b', rulesMd: '' })
        .success,
    ).toBe(false)
  })
})
