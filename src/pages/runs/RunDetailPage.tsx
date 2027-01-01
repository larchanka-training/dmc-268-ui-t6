import { RightOutlined } from '@ant-design/icons'
import { Alert, Breadcrumb, Empty, Flex, Spin, Typography } from 'antd'
import type { FC } from 'react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'

import { expandContext, fetchRunFileSlice, useRunDiff } from '../../entities/diff'
import type { FileDiff } from '../../entities/diff'
import { isActive, isStaleRunning, useRunActions, useRunDetail } from '../../entities/run'
import { useRunComments } from '../../entities/review'
import { useFindingFiltersParams } from '../../features/finding-filters'
import { ApiError } from '../../shared/api/client'
import { useTranslation } from '../../shared/i18n'
import { BlockHeading, PageHeader, PageLoading } from '../../shared/ui'
import { contextChunkLimit, RunDiff, type ContextGap } from '../../widgets/diff-viewer'
import { NotFoundContent } from '../../widgets/not-found'
import { RunControls, RunInspector } from '../../widgets/run-inspector'
import { runDetailLoadMessage, runDiffLoadMessage } from './lib/runLoadErrors'
import styles from './RunDetailPage.module.css'

const { Text } = Typography

function mergeFileLists(base: FileDiff[], overrides: Map<string, FileDiff>): FileDiff[] {
  return base.map((file) => overrides.get(file.filename) ?? file)
}

const RunDetailLoadError: FC<{ error: unknown }> = ({ error }) => {
  if (error instanceof ApiError && error.status === 404) {
    return (
      <div data-testid="run-detail-run-error">
        <NotFoundContent />
      </div>
    )
  }
  return <Empty description={runDetailLoadMessage(error)} data-testid="run-detail-run-error" />
}

const RunDetailPageContent: FC<{ runId: string }> = ({ runId }) => {
  const { t } = useTranslation()
  const now = new Date()
  const runQuery = useRunDetail(runId)
  const diffQuery = useRunDiff(runId)
  const actionsQuery = useRunActions(runId, runQuery.data?.status)
  const commentsQuery = useRunComments(runId)
  const { filters, setFilters, setQuery, resetFilters, navigationKey, subscribeToNavigation } =
    useFindingFiltersParams()
  const [expandedFiles, setExpandedFiles] = useState<Map<string, FileDiff>>(() => new Map())
  const [loadError, setLoadError] = useState<string | null>(null)
  const inflightGapKeyRef = useRef<string | null>(null)

  const handleLoadMore = useCallback(
    (file: FileDiff, gap: ContextGap) => {
      const gapKey = `${file.filename}:${String(gap.startLine)}`
      if (inflightGapKeyRef.current === gapKey) {
        return
      }
      inflightGapKeyRef.current = gapKey
      setLoadError(null)
      void fetchRunFileSlice(runId, {
        path: file.filename,
        offset: gap.startLine - 1,
        limit: contextChunkLimit(gap.count),
      })
        .then((slice) => {
          setExpandedFiles((prev) => {
            const current = prev.get(file.filename) ?? file
            const next = new Map(prev)
            next.set(file.filename, expandContext(current, slice))
            return next
          })
        })
        .catch(() => {
          setLoadError(t('runs.detail.contextLoadFailed'))
        })
        .finally(() => {
          if (inflightGapKeyRef.current === gapKey) {
            inflightGapKeyRef.current = null
          }
        })
    },
    [runId, t],
  )

  const displayFiles = useMemo(() => {
    const base = diffQuery.data ?? []
    return mergeFileLists(base, expandedFiles)
  }, [diffQuery.data, expandedFiles])

  if (runQuery.isLoading) {
    return <PageLoading />
  }

  if (runQuery.isError) {
    return <RunDetailLoadError error={runQuery.error} />
  }

  // Without network a cold query is paused, not missing; it continues by itself on reconnect.
  if (runQuery.isPaused && runQuery.data === undefined) {
    return (
      <Alert
        data-testid="run-detail-run-offline"
        showIcon
        title={t('runs.detail.offline')}
        type="warning"
      />
    )
  }

  if (!runQuery.data) {
    return <Empty description={t('runs.detail.notFound')} data-testid="run-detail-run-error" />
  }

  const run = runQuery.data
  const actions = actionsQuery.data ?? []
  const comments = commentsQuery.data ?? []
  const diffFiles = diffQuery.data
  const showDiffLoadError = diffQuery.isError && diffFiles === undefined
  const findingsPending = isActive(run.status)
  const findingsExpected =
    !isStaleRunning(run, now) && (!run.cancelRequested || run.status === 'publishing')
  // Failed and skipped runs cannot gain published comments while the request is pending.
  const commentsPending =
    commentsQuery.isPending && (run.status === 'succeeded' || run.status === 'cancelled')

  return (
    <div className={styles.page} data-testid="run-detail-page">
      <Breadcrumb
        items={[
          { title: <Link to="/runs">{t('runs.title')}</Link> },
          { title: t('runs.detail.breadcrumb', { number: run.pullRequest.number }) },
        ]}
        separator={<RightOutlined />}
      />

      <PageHeader
        actions={<RunControls run={run} />}
        description={run.pullRequest.title}
        title={t('runs.detail.title', { number: run.pullRequest.number })}
      />

      <RunInspector
        actions={actions}
        actionsLoading={actionsQuery.isLoading && actionsQuery.errorUpdateCount === 0}
        actionsUnavailable={actionsQuery.errorUpdateCount > 0 && !actionsQuery.data}
        budget={run.budget}
        droppedFindings={run.droppedFindings}
        now={now}
        run={run}
        severityCounts={run.severityCounts}
        verdict={run.verdict}
      >
        <section aria-label={t('runs.detail.diffAndFindings')} className={styles.diff}>
          <BlockHeading level={2}>{t('runs.detail.diffAndFindings')}</BlockHeading>
          {loadError ? <Text type="danger">{loadError}</Text> : null}

          {showDiffLoadError ? (
            <Alert
              data-testid="run-detail-diff-error"
              showIcon
              title={runDiffLoadMessage(diffQuery.error)}
              type="error"
            />
          ) : diffQuery.isPending && diffFiles === undefined ? (
            <Flex align="center" className={styles.loading} justify="center">
              <Spin />
            </Flex>
          ) : (
            <RunDiff
              budgetFiles={diffFiles}
              comments={comments}
              commentsPending={commentsPending}
              dataPurged={run.dataPurged}
              files={displayFiles}
              filters={filters}
              filtersNavigationKey={navigationKey}
              subscribeToFiltersNavigation={subscribeToNavigation}
              findings={Array.isArray(run.findings) ? run.findings : []}
              findingsExpected={findingsExpected}
              findingsPending={findingsPending}
              onFiltersChange={setFilters}
              onFiltersQueryChange={setQuery}
              onFiltersReset={resetFilters}
              onLoadMore={run.summaryOnly || run.dataPurged ? undefined : handleLoadMore}
              summaryOnly={run.summaryOnly}
            />
          )}
        </section>
      </RunInspector>
    </div>
  )
}

export const RunDetailPage: FC = () => {
  const { runId } = useParams<{ runId: string }>()
  const { t } = useTranslation()
  if (!runId) {
    return <Empty description={t('runs.detail.noId')} />
  }
  return <RunDetailPageContent key={runId} runId={runId} />
}
