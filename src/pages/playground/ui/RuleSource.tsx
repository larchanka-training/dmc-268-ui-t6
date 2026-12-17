import type { JSX } from 'react'

import { useTranslation } from '../../../shared/i18n'
import { Tag } from '../../../shared/ui'
import { RULES_FILE } from '../lib/simulationMarks'

const DEFAULT_CHECK_PREFIX = 'service-defaults:'

/** The rule a finding rests on (RULES_FORMAT_SPEC §8.2): the rules file, a default check or none. */
export function RuleSource({ ruleName }: { ruleName: string | null }): JSX.Element {
  const { t } = useTranslation()
  const source =
    ruleName === null
      ? t('playground.noRule')
      : ruleName.startsWith(DEFAULT_CHECK_PREFIX)
        ? t('playground.defaultCheck', { id: ruleName.slice(DEFAULT_CHECK_PREFIX.length) })
        : ruleName
  return <Tag variant="outline">{ruleName === RULES_FILE ? <code>{source}</code> : source}</Tag>
}
