import type { SimulationFinding } from '../../../entities/review'
import { RULES_FILE } from './simulationMarks'

/** Lines of the rules text a finding cites. */
export interface CitedRules {
  startLine: number
  endLine: number
  /** Null when the text that was sent is not known or does not have these lines. */
  text: string | null
}

/**
 * What a finding of the rules file cites in `rulesMd`, the text that was sent; `null` for a
 * simulation taken over from a `409`. The lines of a default check are not of this text.
 */
export function citedRules(
  { ruleName, requirementRefs }: SimulationFinding,
  rulesMd: string | null,
): CitedRules[] {
  if (ruleName !== RULES_FILE) {
    return []
  }
  const lines = rulesMd === null ? [] : rulesMd.split('\n')
  return (requirementRefs ?? [])
    .filter(({ checkId }) => checkId === null)
    .map(({ startLine, endLine }) => {
      const cited = lines.slice(startLine - 1, endLine)
      return { startLine, endLine, text: cited.length === 0 ? null : cited.join('\n') }
    })
}
