import { Modal, Typography } from 'antd'
import { useId, type JSX, type ReactNode } from 'react'

import type {
  SimulationContext,
  SimulationFinding,
  SimulationVerification,
} from '../../../entities/review'
import { formatNumber, formatPercent, useTranslation } from '../../../shared/i18n'
import { CodeBlock, FilePath, Tag, type TagProps } from '../../../shared/ui'
import { citedRules } from '../lib/citedRules'
import { RULES_FILE } from '../lib/simulationMarks'
import styles from './FindingInspector.module.css'
import { LineRange } from './LineRange'
import { RuleSource } from './RuleSource'

const VERDICT_TONE: Record<SimulationVerification, TagProps['tone']> = {
  supported: 'success',
  contradicted: 'danger',
  insufficient_context: 'warning',
}

export interface FindingInspectorProps {
  finding: SimulationFinding
  /** What the model got; null when the answer does not say. */
  context: SimulationContext | null
  /** The rules that were sent; null when they are not known. */
  rulesMd: string | null
  open: boolean
  onClose: () => void
}

function Field(props: { name: string; children: ReactNode }): JSX.Element {
  return (
    <div className={styles.field}>
      <dt>{props.name}</dt>
      <dd>{props.children}</dd>
    </div>
  )
}

function Rule({ finding, rulesMd }: Pick<FindingInspectorProps, 'finding' | 'rulesMd'>) {
  const { t } = useTranslation()
  const cited = citedRules(finding, rulesMd)
  return (
    <>
      <RuleSource ruleName={finding.ruleName} />
      {finding.ruleName === RULES_FILE && cited.length === 0 ? (
        <span className={styles.note}>{t('playground.inspector.rulesNotCited')}</span>
      ) : null}
      {cited.map(({ startLine, endLine, text }, index) => (
        // The references of an answer are never reordered, and two of them may be the same.
        <div className={styles.cited} key={index}>
          <span className={styles.note}>
            <LineRange end={endLine} start={startLine} />
          </span>
          {text === null ? (
            <span className={styles.note}>{t('playground.inspector.rulesTextUnknown')}</span>
          ) : (
            <CodeBlock variant="box">{text}</CodeBlock>
          )}
        </div>
      ))}
    </>
  )
}

function Verdict({ verification }: Pick<SimulationFinding, 'verification'>): JSX.Element {
  const { t } = useTranslation()
  if (verification === null || verification === undefined) {
    return <span className={styles.note}>{t('playground.inspector.notVerified')}</span>
  }
  return (
    <Tag tone={VERDICT_TONE[verification]}>
      {t(`playground.inspector.verdicts.${verification}`)}
    </Tag>
  )
}

/** A field with a list of names; nothing when there are none. */
function Names(props: { name: string; items: string[] | null | undefined }): JSX.Element | null {
  const { name, items } = props
  if (items === null || items === undefined || items.length === 0) {
    return null
  }
  return (
    <Field name={name}>
      <ul className={styles.names}>
        {items.map((item, index) => (
          <li key={index}>
            <code>{item}</code>
          </li>
        ))}
      </ul>
    </Field>
  )
}

function ModelContext({ finding, context }: Pick<FindingInspectorProps, 'finding' | 'context'>) {
  const { t } = useTranslation()
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className={styles.section}>
      <h3 className={styles.title} id={titleId}>
        {t('playground.inspector.contextTitle')}
      </h3>
      <dl className={styles.fields}>
        <Field name={t('playground.inspector.file')}>
          <FilePath path={context?.path ?? finding.path} />
        </Field>
        {context?.language ? (
          <Field name={t('playground.inspector.language')}>{context.language}</Field>
        ) : null}
        {context === null ? null : (
          <Field name={t('playground.inspector.tokens')}>{formatNumber(context.tokens)}</Field>
        )}
        <Names items={context?.symbols} name={t('playground.inspector.symbols')} />
        <Names items={context?.imports} name={t('playground.inspector.imports')} />
      </dl>
      {context === null ? (
        <span className={styles.note}>{t('playground.inspector.noContext')}</span>
      ) : null}
    </section>
  )
}

/** Why the AI said this: the rule, the confidence, the verdict and what the model got. */
export function FindingInspector(props: FindingInspectorProps): JSX.Element {
  const { finding, context, rulesMd, open, onClose } = props
  const { t } = useTranslation()
  return (
    <Modal footer={null} onCancel={onClose} open={open} title={t('playground.inspector.title')}>
      <div className={styles.section}>
        <Typography.Text strong>{finding.title}</Typography.Text>
        <dl className={styles.fields}>
          <Field name={t('playground.inspector.rule')}>
            <Rule finding={finding} rulesMd={rulesMd} />
          </Field>
          <Field name={t('playground.inspector.confidence')}>
            {formatPercent(finding.confidence)}
          </Field>
          <Field name={t('playground.inspector.verifier')}>
            <Verdict verification={finding.verification} />
          </Field>
        </dl>
        <ModelContext context={context} finding={finding} />
      </div>
    </Modal>
  )
}
