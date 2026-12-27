import { Alert, Empty, Typography } from 'antd'
import type { JSX } from 'react'

import { isFinalSimulationError, type RulesSimulation } from '../../../entities/review'
import { formatUsd, useTranslation } from '../../../shared/i18n'
import { Spinner } from '../../../shared/ui'
import { RulesDiagnosticList } from '../../../widgets/repository-rules'
import {
  rejectedRulesDiagnostics,
  simulationFailureMessage,
  simulationReadErrorMessage,
  simulationStartErrorMessage,
} from '../lib/simulationErrors'
import type { SimulationLaunch } from '../lib/simulationLaunch'
import { FindingItem } from './FindingItem'
import { FiredRules } from './FiredRules'
import styles from './SimulationResult.module.css'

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

type FinishedProps = Pick<SimulationResultProps, 'codeLines' | 'onShowLine'> & {
  launch: SimulationLaunch
}

function SucceededSimulation(
  props: FinishedProps & { simulation: Extract<RulesSimulation, { status: 'succeeded' }> },
): JSX.Element {
  const { launch, simulation, codeLines, onShowLine } = props
  const { t } = useTranslation()
  const { findings, stopReason } = simulation
  if (stopReason !== null) {
    return <Alert showIcon title={t(`playground.stopReasons.${stopReason}`)} type="warning" />
  }
  if (findings.length === 0) {
    return <Empty description={t('playground.noFindings')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
  }
  return (
    <>
      <FiredRules findings={findings} />
      <ul aria-label={t('playground.findings')} className={styles.findings}>
        {findings.map((finding, index) => (
          // A finding has no id: the list is replaced whole, never reordered.
          <FindingItem
            codeLine={codeLines[index]?.[0]}
            context={simulation.context ?? null}
            finding={finding}
            key={index}
            onShowLine={onShowLine}
            rulesMd={launch.input?.rulesMd ?? null}
          />
        ))}
      </ul>
    </>
  )
}

function FinishedSimulation(
  props: FinishedProps & {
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
      {simulation.status === 'failed' ? null : (
        <SucceededSimulation
          codeLines={codeLines}
          launch={launch}
          onShowLine={onShowLine}
          simulation={simulation}
        />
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
