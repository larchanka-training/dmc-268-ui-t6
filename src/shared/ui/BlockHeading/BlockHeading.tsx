import type { JSX, ReactNode, Ref } from 'react'

import { cx } from '../lib/cx'
import styles from './BlockHeading.module.css'

/** HTML heading level. A page title stays `PageHeader`; this is a block heading. */
export type BlockHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export interface BlockHeadingProps {
  level: BlockHeadingLevel
  children: ReactNode
  id?: string
  /** Layout only (margin). Size and weight stay in this component. */
  className?: string
  /**
   * Set when a screen moves focus here from code. `-1` is focusable by `focus()` and is not a
   * Tab stop.
   */
  tabIndex?: number
  /** Ref of the heading element. */
  ref?: Ref<HTMLHeadingElement>
}

const TAG = {
  1: 'h1',
  2: 'h2',
  3: 'h3',
  4: 'h4',
  5: 'h5',
  6: 'h6',
} as const

/** Heading of a block: 15px / 600 (design system §4, «Заголовок блока»). */
export function BlockHeading(props: BlockHeadingProps): JSX.Element {
  const { level, children, id, className, tabIndex, ref } = props
  const Tag = TAG[level]
  return (
    <Tag className={cx(styles.heading, className)} id={id} ref={ref} tabIndex={tabIndex}>
      {children}
    </Tag>
  )
}
