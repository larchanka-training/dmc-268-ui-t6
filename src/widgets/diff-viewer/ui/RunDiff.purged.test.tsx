// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { diffApi, fromPatch } from '../../../entities/diff'
import type { FindingView } from '../../../entities/review'
import { EMPTY_FINDING_FILTERS } from '../../../features/finding-filters'
import { i18n } from '../../../shared/i18n'
import { RunDiff } from './RunDiff'

// api PIPELINE_SPEC §1.2: once the retention job clears a run, `/diff` still lists its files,
// each with `patch: null`; a cleared run that had no files lists none.
const PURGED_DIFF_WIRE = [
  { filename: 'src/retention/cleanup.ts', patch: null },
  { filename: 'src/retention/policy.ts', patch: null },
]

const PURGED_FINDING: FindingView = {
  id: '44444444-4444-4444-8444-000000000243',
  file: 'src/retention/cleanup.ts',
  oldLine: null,
  newLine: 12,
  endLine: null,
  side: 'RIGHT',
  severity: 'high',
  category: 'correctness',
  title: 'Finding on a purged file',
  body: 'The body stays after the purge.',
  suggestion: null,
  confidence: 0.8,
  ruleName: null,
}

function purgedFiles() {
  return diffApi.diff.response.parse(PURGED_DIFF_WIRE).map(fromPatch)
}

afterEach(() => {
  cleanup()
})

describe('RunDiff: purged run (#243)', () => {
  it('shows the purged notice, the file names and the findings instead of the diff', () => {
    const { container } = render(
      <RunDiff dataPurged files={purgedFiles()} findings={[PURGED_FINDING]} summaryOnly={false} />,
    )

    expect(screen.getByText('Дифф удалён как устаревший')).toBeTruthy()
    expect(
      screen.getByText(
        'Срок хранения прогона истёк, текст диффа удалён. Вердикт, счётчики критичности и замечания остались.',
      ),
    ).toBeTruthy()
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'src/retention/cleanup.ts',
      'src/retention/policy.ts',
    ])
    expect(screen.queryByText('Бинарный файл или пустой дифф')).toBeNull()
    expect(container.querySelector('table.diff-unified, table.diff-split')).toBeNull()
    const outside = screen.getByTestId('findings-outside-diff')
    expect(within(outside).getByText('Finding on a purged file')).toBeTruthy()
  })

  it('shows the purged notice and the findings for a purged run that had no files', () => {
    render(<RunDiff dataPurged files={[]} findings={[PURGED_FINDING]} summaryOnly={false} />)

    expect(screen.getByText('Дифф удалён как устаревший')).toBeTruthy()
    const outside = screen.getByTestId('findings-outside-diff')
    expect(within(outside).getByText('Finding on a purged file')).toBeTruthy()
  })

  it('shows only the purged notice for a purged summary-only run', () => {
    render(<RunDiff dataPurged files={purgedFiles()} findings={[]} summaryOnly />)

    expect(screen.getByText('Дифф удалён как устаревший')).toBeTruthy()
    expect(screen.queryByText('Построчного ревью нет')).toBeNull()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('states the purged notice in English without a day count', async () => {
    await i18n.changeLanguage('en')

    render(<RunDiff dataPurged files={purgedFiles()} findings={[]} summaryOnly={false} />)

    expect(screen.getByText('Diff deleted as outdated')).toBeTruthy()
    expect(
      screen.getByText(
        'The run is past its retention period, so its diff text was deleted. The verdict, severity counts and findings remain.',
      ),
    ).toBeTruthy()
    expect(screen.queryByText(/\d+ days?/)).toBeNull()
  })

  it('keeps the file filter working on a purged run', () => {
    render(
      <RunDiff
        dataPurged
        files={purgedFiles()}
        filters={{ ...EMPTY_FINDING_FILTERS, files: ['src/retention/policy.ts'] }}
        findings={[PURGED_FINDING]}
        onFiltersChange={vi.fn()}
        summaryOnly={false}
      />,
    )

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'src/retention/policy.ts',
    ])
    expect(screen.queryByText('Finding on a purged file')).toBeNull()
  })
})
