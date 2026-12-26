import type { JSX } from 'react'

import { useTranslation } from '../../../shared/i18n'

/** "Line 3" or "Lines 2–3". */
export function LineRange({ start, end }: { start: number; end: number }): JSX.Element {
  const { t } = useTranslation()
  return (
    <>{start < end ? t('playground.lines', { start, end }) : t('playground.line', { line: end })}</>
  )
}
