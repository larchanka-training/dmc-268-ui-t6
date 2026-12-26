import { describe, expect, it } from 'vitest'

import type { SimulationFinding } from '../../../entities/review'
import { citedRules } from './citedRules'

const RULES = '# Security\n\nParameterize SQL.\nNo secrets in logs.'

function finding(
  requirementRefs: SimulationFinding['requirementRefs'],
  ruleName: string | null = '.review/rules.md',
) {
  return {
    path: 'app.py',
    line: 1,
    startLine: null,
    severity: 'high',
    category: 'security',
    title: 'Title',
    body: 'Body',
    suggestion: null,
    confidence: 0.8,
    ruleName,
    requirementRefs,
  } satisfies SimulationFinding
}

describe('citedRules', () => {
  it('gives each cited range with its text', () => {
    expect(
      citedRules(
        finding([
          { startLine: 3, endLine: 4, checkId: null },
          { startLine: 1, endLine: 1, checkId: null },
        ]),
        RULES,
      ),
    ).toEqual([
      { startLine: 3, endLine: 4, text: 'Parameterize SQL.\nNo secrets in logs.' },
      { startLine: 1, endLine: 1, text: '# Security' },
    ])
  })

  it('gives the range without a text when the rules are not known or do not have it', () => {
    const cited = finding([{ startLine: 9, endLine: 9, checkId: null }])

    expect(citedRules(cited, null)).toEqual([{ startLine: 9, endLine: 9, text: null }])
    expect(citedRules(cited, RULES)).toEqual([{ startLine: 9, endLine: 9, text: null }])
  })

  it('leaves out the lines of a default check, and all of them for another rule', () => {
    expect(citedRules(finding([{ startLine: 1, endLine: 1, checkId: 'E2' }]), RULES)).toEqual([])
    expect(
      citedRules(
        finding([{ startLine: 1, endLine: 1, checkId: null }], 'service-defaults:E2'),
        RULES,
      ),
    ).toEqual([])
  })

  it('has nothing for a finding without references', () => {
    expect(citedRules(finding(null), RULES)).toEqual([])
    expect(citedRules(finding(undefined), RULES)).toEqual([])
  })
})
