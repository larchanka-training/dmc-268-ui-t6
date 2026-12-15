import { useId, type JSX } from 'react'

import type { SimulationFinding } from '../../../entities/review'
import { useTranslation } from '../../../shared/i18n'
import { RULES_FILE } from '../lib/simulationMarks'
import { RuleSource } from './RuleSource'
import styles from './SimulationResult.module.css'

/** How many findings rest on each rule: the rules file first, then the checks as they come. */
function countByRule(findings: readonly SimulationFinding[]): [string, number][] {
  const counts = new Map<string, number>()
  for (const { ruleName } of findings) {
    if (ruleName !== null) {
      counts.set(ruleName, (counts.get(ruleName) ?? 0) + 1)
    }
  }
  return [...counts].sort(([a], [b]) => Number(b === RULES_FILE) - Number(a === RULES_FILE))
}

/** The rules the findings rest on; nothing when none of them names a rule. */
export function FiredRules(props: { findings: readonly SimulationFinding[] }): JSX.Element | null {
  const { t } = useTranslation()
  const titleId = useId()
  const rules = countByRule(props.findings)
  if (rules.length === 0) {
    return null
  }
  return (
    <div className={styles.rules}>
      <span className={styles.rulesTitle} id={titleId}>
        {t('playground.rulesFired')}
      </span>
      <ul aria-labelledby={titleId} className={styles.rulesList}>
        {rules.map(([ruleName, count]) => (
          <li className={styles.meta} key={ruleName}>
            <RuleSource ruleName={ruleName} />
            <span>{t('playground.findingsCount', { count })}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
