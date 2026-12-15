import { Alert, Button, Empty, Typography } from 'antd'
import type { JSX } from 'react'

import {
  isFinalSimulationError,
  SEVERITY_LABEL,
  SEVERITY_TAG,
  type RulesSimulation,
  type SimulationFinding,
} from '../../../entities/review'
import { formatPercent, formatUsd, useTranslation } from '../../../shared/i18n'
import { Spinner, Tag } from '../../../shared/ui'
import { RulesDiagnosticList } from '../../../widgets/repository-rules'
import {
  rejectedRulesDiagnostics,
  simulationFailureMessage,
  simulationReadErrorMessage,
  simulationStartErrorMessage,
} from '../lib/simulationErrors'
import type { SimulationLaunch } from '../lib/simulationLaunch'
import styles from './SimulationResult.module.css'

const RULES_FILE = '.review/rules.md'
const DEFAULT_CHECK_PREFIX = 'service-defaults:'

export interface SimulationResultProps {
  /** The POST is on its way. */
  starting: boolean
  /** Why the POST was refused; null when it was not, or when the page follows the one a 409 named. */
  startError: Error | null
  launch: SimulationLaunch | null
  simulation: RulesSimulation | undefined
  /** The last failed GET; the asking goes on through a server failure and stops on a final one. */
  readError: Error | null
  /** The lines of the code editor each finding is about, in the order of the findings. */
  codeLines: readonly (readonly number[])[]
  onShowLine: (line: number) => void
}

/** A simulation costs a cent or so: below a dollar it keeps four decimals, `formatUsd` two. */
function simulationCost(costUsd: number): string {
  return costUsd === 0 || costUsd >= 1 ? formatUsd(costUsd) : `$${costUsd.toFixed(4)}`
}

function Progress(props: { text: string }): JSX.Element {
  return (
    <div className={styles.progress} role="status">
      <Spinner label={null} size="sm" />
      <span>{props.text}</span>
    </div>
  )
}

function FindingItem(props: {
  finding: SimulationFinding
  /** The line of the code editor it starts on; undefined when the editor does not show it. */
  codeLine: number | undefined
  onShowLine: (line: number) => void
}): JSX.Element {
  const { finding, codeLine, onShowLine } = props
  const { t } = useTranslation()
  const tag = SEVERITY_TAG[finding.severity]
  const { line, startLine, ruleName } = finding
  const lines =
    startLine !== null && startLine < line
      ? t('playground.lines', { start: startLine, end: line })
      : t('playground.line', { line })
  const source =
    ruleName === null
      ? t('playground.noRule')
      : ruleName.startsWith(DEFAULT_CHECK_PREFIX)
        ? t('playground.defaultCheck', { id: ruleName.slice(DEFAULT_CHECK_PREFIX.length) })
        : ruleName
  return (
    <li className={styles.finding}>
      <div className={styles.head}>
        <Tag tone={tag.tone} variant={tag.variant}>
          {SEVERITY_LABEL[finding.severity]}
        </Tag>
        <Typography.Text strong>{finding.title}</Typography.Text>
      </div>
      <Typography.Paragraph className={styles.body}>{finding.body}</Typography.Paragraph>
      <div className={styles.meta}>
        {codeLine === undefined ? (
          <span>{lines}</span>
        ) : (
          <Button
            className={styles.line}
            onClick={() => {
              onShowLine(codeLine)
            }}
            size="small"
            type="link"
          >
            {lines}
          </Button>
        )}
        <Tag variant="outline">{ruleName === RULES_FILE ? <code>{source}</code> : source}</Tag>
        <span>{t('playground.confidence', { percent: formatPercent(finding.confidence) })}</span>
      </div>
    </li>
  )
}

function StartError({ error }: { error: Error }): JSX.Element {
  const diagnostics = rejectedRulesDiagnostics(error)
  return (
    <Alert
      description={
        diagnostics === null ? undefined : <RulesDiagnosticList diagnostics={diagnostics} />
      }
      showIcon
      title={simulationStartErrorMessage(error)}
      type="error"
    />
  )
}

function PendingSimulation(props: {
  simulation: RulesSimulation | undefined
  readError: Error | null
}): JSX.Element {
  const { simulation, readError } = props
  const { t } = useTranslation()
  // The POST answered `queued`: so it is until a GET says otherwise.
  return (
    <>
      {readError === null ? null : (
        <Alert showIcon title={simulationReadErrorMessage(readError)} type="error" />
      )}
      {readError !== null && isFinalSimulationError(readError) ? null : (
        <Progress
          text={simulation?.status === 'running' ? t('playground.running') : t('playground.queued')}
        />
      )}
    </>
  )
}

function FinishedSimulation(
  props: Pick<SimulationResultProps, 'codeLines' | 'onShowLine'> & {
    launch: SimulationLaunch
    simulation: Exclude<RulesSimulation, { status: 'queued' | 'running' }>
  },
): JSX.Element {
  const { launch, simulation, codeLines, onShowLine } = props
  const { t } = useTranslation()
  const cost = simulationCost(simulation.costUsd)
  return (
    <>
      {launch.repositoryName === null ? (
        <Typography.Text type="secondary">{t('playground.earlier')}</Typography.Text>
      ) : null}
      {simulation.status === 'failed' ? (
        <Alert showIcon title={simulationFailureMessage(simulation.errorCode)} type="error" />
      ) : null}
      <Typography.Text type="secondary">
        {launch.repositoryName === null
          ? t('playground.costEarlier', { cost })
          : t('playground.cost', { cost, repository: launch.repositoryName })}
      </Typography.Text>
      {simulation.status === 'failed' ? null : simulation.findings.length === 0 ? (
        <Empty description={t('playground.noFindings')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <ul aria-label={t('playground.findings')} className={styles.findings}>
          {simulation.findings.map((finding, index) => (
            // A finding has no id: the list is replaced whole, never reordered.
            <FindingItem
              codeLine={codeLines[index]?.[0]}
              finding={finding}
              key={index}
              onShowLine={onShowLine}
            />
          ))}
        </ul>
      )}
    </>
  )
}

/** The right column of the playground: the progress, the cost and the findings of a simulation. */
export function SimulationResult(props: SimulationResultProps): JSX.Element {
  const { starting, startError, launch, simulation, readError, codeLines, onShowLine } = props
  const { t } = useTranslation()

  if (starting) {
    return <Progress text={t('playground.starting')} />
  }
  if (startError !== null) {
    return <StartError error={startError} />
  }
  if (launch === null) {
    return <Empty description={t('playground.resultEmpty')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
  }
  if (
    simulation === undefined ||
    simulation.status === 'queued' ||
    simulation.status === 'running'
  ) {
    return <PendingSimulation readError={readError} simulation={simulation} />
  }
  return (
    <FinishedSimulation
      codeLines={codeLines}
      launch={launch}
      onShowLine={onShowLine}
      simulation={simulation}
    />
  )
}
