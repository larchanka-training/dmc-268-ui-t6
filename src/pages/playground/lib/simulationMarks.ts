import type { RulesSimulation, RulesSimulationInput } from '../../../entities/review'
import { findingLines } from './findingLines'
import type { SimulationLaunch } from './simulationLaunch'

/** The rule name of a finding that rests on the rules text (RULES_FORMAT_SPEC §8.2). */
export const RULES_FILE = '.review/rules.md'

/** What the findings of a simulation point at in the texts that were sent. */
export interface SimulationMarks {
  /** The lines of the code editor, per finding in the order of the answer. */
  code: readonly (readonly number[])[]
  /** How many findings rest on the rules text. */
  rulesFindings: number
}

export const NO_MARKS: SimulationMarks = { code: [], rulesFindings: 0 }

export function simulationMarks(
  launch: SimulationLaunch | null,
  simulation: RulesSimulation | undefined,
): SimulationMarks {
  const input = launch?.input ?? null
  if (input === null || simulation?.status !== 'succeeded') {
    return NO_MARKS
  }
  const { findings } = simulation
  return {
    code: findingLines(findings, input),
    rulesFindings: findings.filter(({ ruleName }) => ruleName === RULES_FILE).length,
  }
}

/** Whether the editors still hold what was sent: an edit moves the lines the findings name. */
export function holdsSentText(
  launch: SimulationLaunch | null,
  editors: Pick<RulesSimulationInput, 'mode' | 'content' | 'rulesMd'>,
): boolean {
  const input = launch?.input ?? null
  return (
    input !== null &&
    input.mode === editors.mode &&
    input.content === editors.content &&
    input.rulesMd === editors.rulesMd
  )
}
