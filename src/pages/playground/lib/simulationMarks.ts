import type {
  RulesSimulation,
  RulesSimulationInput,
  SimulationFinding,
} from '../../../entities/review'
import { findingLines } from './findingLines'
import type { SimulationLaunch } from './simulationLaunch'

/** The rule name of a finding that rests on the rules text (RULES_FORMAT_SPEC §8.2). */
export const RULES_FILE = '.review/rules.md'

/** What the findings of a simulation point at in the texts that were sent. */
export interface SimulationMarks {
  /** The lines of the code editor, per finding in the order of the answer. */
  code: readonly (readonly number[])[]
  /** The lines of the rules editor the findings cite; none without `requirementRefs`. */
  rules: readonly number[]
  /** How many findings rest on the rules text. */
  rulesFindings: number
}

export const NO_MARKS: SimulationMarks = { code: [], rules: [], rulesFindings: 0 }

function citedRulesLines(findings: readonly SimulationFinding[], rulesMd: string): number[] {
  const lineCount = rulesMd.split('\n').length
  const lines = new Set<number>()
  for (const { startLine, endLine, checkId } of findings.flatMap(
    ({ requirementRefs }) => requirementRefs ?? [],
  )) {
    if (checkId !== null) {
      // The lines of a default check are not of this text.
      continue
    }
    for (let line = startLine; line <= Math.min(endLine, lineCount); line += 1) {
      lines.add(line)
    }
  }
  return [...lines]
}

export function simulationMarks(
  launch: SimulationLaunch | null,
  simulation: RulesSimulation | undefined,
): SimulationMarks {
  const input = launch?.input ?? null
  if (input === null || simulation?.status !== 'succeeded') {
    return NO_MARKS
  }
  const { findings } = simulation
  const byRules = findings.filter(({ ruleName }) => ruleName === RULES_FILE)
  return {
    code: findingLines(findings, input),
    rules: citedRulesLines(byRules, input.rulesMd),
    rulesFindings: byRules.length,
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
