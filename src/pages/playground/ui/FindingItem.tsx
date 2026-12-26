import { Button, Typography } from 'antd'
import { useId, useState, type JSX } from 'react'

import {
  SEVERITY_LABEL,
  SEVERITY_TAG,
  type SimulationContext,
  type SimulationFinding,
} from '../../../entities/review'
import { formatPercent, useTranslation } from '../../../shared/i18n'
import { Tag } from '../../../shared/ui'
import { FindingInspector } from './FindingInspector'
import { LineRange } from './LineRange'
import { RuleSource } from './RuleSource'
import styles from './SimulationResult.module.css'

export interface FindingItemProps {
  finding: SimulationFinding
  /** The line of the code editor it starts on; undefined when the editor does not show it. */
  codeLine: number | undefined
  onShowLine: (line: number) => void
  /** What the model got; null when the answer does not say. */
  context: SimulationContext | null
  /** The rules that were sent; null when they are not known. */
  rulesMd: string | null
}

function FindingLines(
  props: Pick<FindingItemProps, 'finding' | 'codeLine' | 'onShowLine'>,
): JSX.Element {
  const { finding, codeLine, onShowLine } = props
  const lines = <LineRange end={finding.line} start={finding.startLine ?? finding.line} />
  if (codeLine === undefined) {
    return <span>{lines}</span>
  }
  return (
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
  )
}

/** A finding of a simulation, with the card that says why the AI made it. */
export function FindingItem(props: FindingItemProps): JSX.Element {
  const { finding, codeLine, onShowLine, context, rulesMd } = props
  const { t } = useTranslation()
  const titleId = useId()
  const [inspected, setInspected] = useState(false)
  const tag = SEVERITY_TAG[finding.severity]
  return (
    <li className={styles.finding}>
      <div className={styles.head}>
        <Tag tone={tag.tone} variant={tag.variant}>
          {SEVERITY_LABEL[finding.severity]}
        </Tag>
        <Typography.Text id={titleId} strong>
          {finding.title}
        </Typography.Text>
      </div>
      <Typography.Paragraph className={styles.body}>{finding.body}</Typography.Paragraph>
      <div className={styles.meta}>
        <FindingLines codeLine={codeLine} finding={finding} onShowLine={onShowLine} />
        <RuleSource ruleName={finding.ruleName} />
        <span>{t('playground.confidence', { percent: formatPercent(finding.confidence) })}</span>
        <Button
          aria-describedby={titleId}
          aria-haspopup="dialog"
          className={styles.line}
          onClick={() => {
            setInspected(true)
          }}
          size="small"
          type="link"
        >
          {t('playground.inspector.title')}
        </Button>
      </div>
      <FindingInspector
        context={context}
        finding={finding}
        onClose={() => {
          setInspected(false)
        }}
        open={inspected}
        rulesMd={rulesMd}
      />
    </li>
  )
}
