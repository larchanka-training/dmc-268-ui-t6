import type { JSX } from 'react'
import { Alert, List } from 'antd'

import type { FileDiff } from '../../../entities/diff'
import { findingCardKey } from '../lib/findingCardKey'
import { mergeFindings } from '../lib/mergeFindings'
import { highlightBudgetLines } from '../lib/tokensForHunks'
import type { FindingView, ReviewComment } from '../../../entities/review'
import {
  EMPTY_FINDING_FILTERS,
  FindingFiltersBar,
  type SubscribeFilterNavigation,
  effectiveFileFilter,
  hasContentFilter,
  matchesFindingFilters,
  type FindingFilters,
  type FindingFiltersChange,
} from '../../../features/finding-filters'
import type { ContextGap } from '../model/types'
import { useTranslation } from '../../../shared/i18n'
import { FilePath } from '../../../shared/ui'
import { InlineComment } from './InlineComment'
import { DiffViewer } from './DiffViewer'

interface RunDiffProps {
  summaryOnly: boolean
  /** The retention job cleared the diff text (api PIPELINE_SPEC §1.2); `patch: null` alone does not say so. */
  dataPurged?: boolean
  files: FileDiff[]
  /** Files as fetched, before context expansion; the total highlight budget counts these. Defaults to `files`. */
  budgetFiles?: FileDiff[]
  findings: FindingView[]
  comments?: ReviewComment[]
  fileTotalLines?: Record<string, number>
  onLoadMore?: (file: FileDiff, gap: ContextGap) => void
  /** Applied only together with `onFiltersChange`; without it the run renders unfiltered. */
  filters?: FindingFilters
  onFiltersChange?: (change: FindingFiltersChange, options?: { replace?: boolean }) => void
  /** Defaults to `onFiltersChange(EMPTY_FINDING_FILTERS)`. */
  onFiltersReset?: () => void
  /** The debounced search text; defaults to `onFiltersChange({ query }, { replace: true })`. */
  onFiltersQueryChange?: (query: string) => void
  /** Comments may still add findings, so "nothing matches" is not shown. */
  commentsPending?: boolean
  /** The active run has not finished producing findings; content filters must keep its files visible. */
  findingsPending?: boolean
  /** Whether the active run can still publish findings. Only affects the waiting text. */
  findingsExpected?: boolean
  /** Fallback after commit for navigation the page did not make when no subscription is supplied. */
  filtersNavigationKey?: number
  /** Notifies the search box before an external navigation commits so it drops pending text. */
  subscribeToFiltersNavigation?: SubscribeFilterNavigation
}

/**
 * Summary-only alert title. `summaryOnly` is a boolean and does not say which
 * reason applied, so this copy never claims the diff exceeded a line limit.
 */
const SUMMARY_ONLY_ALERT_TITLE = 'runs.diff.summaryOnlyTitle' as const

function findingsOutsideVisibleDiff(files: FileDiff[], findings: FindingView[]): FindingView[] {
  const byFilename = new Map(files.map((file) => [file.filename, file]))
  return findings.filter((finding) => {
    const file = byFilename.get(finding.file)
    if (file === undefined) {
      return true
    }
    return !file.hasPatch || file.chunks.length === 0
  })
}

/**
 * Every finding the page shows: the run findings plus all comments
 * (a summary-only run renders no comments).
 */
function displayedFindings(
  summaryOnly: boolean,
  findings: FindingView[],
  comments: ReviewComment[],
): FindingView[] {
  if (summaryOnly) {
    return findings
  }
  return mergeFindings(findings, comments)
}

function outsideCards(findings: FindingView[], searchActive: boolean): JSX.Element[] {
  return findings.map((finding) => (
    <InlineComment
      defaultExpanded={searchActive}
      file={{ filename: finding.file, chunks: [], hasPatch: false }}
      finding={finding}
      key={findingCardKey(finding.id, searchActive)}
      showFile
    />
  ))
}

export function RunDiff(props: RunDiffProps): JSX.Element {
  const { t } = useTranslation()
  const {
    summaryOnly,
    dataPurged = false,
    files,
    budgetFiles,
    findings,
    comments = [],
    fileTotalLines,
    onLoadMore,
    filters = EMPTY_FINDING_FILTERS,
    onFiltersChange,
    onFiltersReset,
    onFiltersQueryChange,
    commentsPending = false,
    findingsPending = false,
    findingsExpected = true,
    filtersNavigationKey,
    subscribeToFiltersNavigation,
  } = props

  const activeFilters = onFiltersChange === undefined ? EMPTY_FINDING_FILTERS : filters
  const displayed = displayedFindings(summaryOnly, findings, comments)
  const noFindings = displayed.length === 0 && !commentsPending
  const runFiles = [
    ...new Set([...files.map((file) => file.filename), ...displayed.map((f) => f.file)]),
  ]
  const effectiveFiles = effectiveFileFilter(activeFilters.files, runFiles)
  const contentFilter = hasContentFilter(activeFilters)
  const filtering = effectiveFiles.length > 0 || contentFilter
  const searchActive = activeFilters.query.trim() !== ''
  const shownFindings = displayed.filter((finding) =>
    matchesFindingFilters(finding, activeFilters, effectiveFiles),
  )
  const filesWithHits = new Set(shownFindings.map((finding) => finding.file))
  const visibleFiles = files.filter(
    (file) =>
      (effectiveFiles.length === 0 || effectiveFiles.includes(file.filename)) &&
      (findingsPending || noFindings || !contentFilter || filesWithHits.has(file.filename)),
  )

  // A purged or summary-only run shows file names only, so every finding sits outside the diff.
  const noDiff = summaryOnly || dataPurged
  const outsideFindings = noDiff ? shownFindings : findingsOutsideVisibleDiff(files, shownFindings)
  // The highlight budget is the whole run's, never the visible files'.
  const diffTotalLines = highlightBudgetLines(budgetFiles ?? files)

  const controls = onFiltersChange
    ? {
        onChange: onFiltersChange,
        onQueryChange:
          onFiltersQueryChange ??
          ((query: string) => {
            onFiltersChange({ query }, { replace: true })
          }),
        onReset:
          onFiltersReset ??
          (() => {
            onFiltersChange(EMPTY_FINDING_FILTERS)
          }),
      }
    : undefined
  const filtersBar = controls ? (
    <FindingFiltersBar
      empty={
        filtering &&
        !noFindings &&
        shownFindings.length === 0 &&
        !commentsPending &&
        !findingsPending
      }
      fileOptions={runFiles.map((file) => ({
        file,
        count: displayed.filter((finding) => finding.file === file).length,
      }))}
      filters={filters}
      findingsExpected={findingsExpected}
      findingsPending={findingsPending}
      navigationKey={filtersNavigationKey}
      subscribeToNavigation={subscribeToFiltersNavigation}
      onChange={controls.onChange}
      onQueryChange={controls.onQueryChange}
      onReset={controls.onReset}
      shown={shownFindings.length}
      total={displayed.length}
    />
  ) : null

  if (noDiff) {
    return (
      <div className="run-diff">
        {filtersBar}
        {dataPurged ? (
          <Alert
            description={t('runs.diff.purgedBody')}
            title={t('runs.diff.purgedTitle')}
            type="info"
          />
        ) : (
          <Alert
            description={t('runs.diff.summaryOnlyBody')}
            title={t(SUMMARY_ONLY_ALERT_TITLE)}
            type="info"
          />
        )}
        {visibleFiles.length > 0 || !filtering ? (
          <List
            dataSource={visibleFiles.map((f) => f.filename)}
            renderItem={(filename) => (
              <List.Item>
                <FilePath path={filename} />
              </List.Item>
            )}
          />
        ) : null}
        {outsideFindings.length > 0 ? (
          <Alert
            data-testid="findings-outside-diff"
            description={<div>{outsideCards(outsideFindings, searchActive)}</div>}
            className="diff-outside"
            title={t('runs.diff.outside')}
            type="warning"
          />
        ) : null}
      </div>
    )
  }

  return (
    <div className="run-diff">
      {filtersBar}
      {visibleFiles.map((file) => (
        <div key={file.filename}>
          <DiffViewer
            diffTotalLines={diffTotalLines}
            file={file}
            findings={shownFindings}
            onLoadMore={
              onLoadMore
                ? (gap) => {
                    onLoadMore(file, gap)
                  }
                : undefined
            }
            searchActive={searchActive}
            totalLines={fileTotalLines?.[file.filename]}
          />
        </div>
      ))}
      {outsideFindings.length > 0 ? (
        <Alert
          data-testid="findings-outside-diff"
          description={<div>{outsideCards(outsideFindings, searchActive)}</div>}
          className="diff-outside"
          title={t('runs.diff.outside')}
          type="warning"
        />
      ) : null}
    </div>
  )
}
