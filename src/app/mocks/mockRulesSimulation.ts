import { languageFromFilename } from '../../entities/diff'
import {
  RulesSimulationInputSchema,
  type RulesSimulation,
  type RulesSimulationAccepted,
  type RulesSimulationInput,
  type SimulationContext,
  type SimulationFinding,
} from '../../entities/review'
import { ApiError } from '../../shared/api/client'

// Review simulations of the rules playground (api#311), as `entities/review/model/rulesSimulation.ts`
// reads them, with the fields of the finding card that the api does not send yet. As with the RAG
// index, the simulation moves by the number of GETs, not by time (FRONTEND_ARCHITECTURE §8): the first GET
// sees it `queued`, the second `running`, the third and later `succeeded`. Refusals other than
// these (budget, rules that do not parse, a failed model) are the tests' business
// (`withMockTransportOverlay`). Ids start with `5a5a5a5a-5a5a-4a5a-8a5a`, which
// `scripts/verify-prod-bundle.sh` looks for in the prod bundle.

const ID_PREFIX = '5a5a5a5a-5a5a-4a5a-8a5a-'
const CONTENT_LIMIT_BYTES = 64 * 1024
const GETS_TO_FINISH = 3

interface StoredSimulation {
  id: string
  input: RulesSimulationInput
  gets: number
}

const simulations = new Map<string, StoredSimulation>()
let sequence = 0

export function resetMockRulesSimulations(): void {
  simulations.clear()
  sequence = 0
}

function isActive(simulation: StoredSimulation): boolean {
  return simulation.gets < GETS_TO_FINISH
}

/** The n-th line a finding may name: of the code or, for a diff, of the new side of its first hunk. */
function lineNamer({ mode, content }: RulesSimulationInput): (n: number) => number {
  const hunk = mode === 'diff' ? /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/m.exec(content) : null
  const first = hunk === null ? 1 : Number(hunk[1])
  const count = hunk === null ? content.split('\n').length : Number(hunk[2] ?? 1)
  return (n) => Math.max(1, first + Math.min(n, count) - 1)
}

/** The finding by the rules text, when there is one; it cites the first line that has any. */
function findingsByRules(
  { rulesMd }: RulesSimulationInput,
  path: string,
  at: (n: number) => number,
): SimulationFinding[] {
  const citedLine = rulesMd.split('\n').findIndex((line) => line.trim() !== '') + 1
  return citedLine === 0
    ? []
    : [
        {
          path,
          line: at(2),
          startLine: at(1),
          severity: 'high',
          category: 'security',
          title: 'Query built from user input',
          body: 'The rules ask for parameterized queries; this one is built by concatenation.',
          suggestion: null,
          confidence: 0.86,
          ruleName: '.review/rules.md',
          requirementRefs: [{ startLine: citedLine, endLine: citedLine, checkId: null }],
          verification: 'supported',
        },
      ]
}

function reviewedPath({ path }: RulesSimulationInput): string {
  return path === '' ? 'snippet' : path
}

function fixtureContext(input: RulesSimulationInput): SimulationContext {
  const path = reviewedPath(input)
  return {
    path,
    language: languageFromFilename(path),
    tokens: 1240,
    symbols: ['load_total', 'Order.add'],
    imports: ['sqlite3', 'app.db'],
  }
}

/** Findings by the rules text (when there is one), by a default check and by no rule. */
function fixtureFindings(input: RulesSimulationInput): SimulationFinding[] {
  const at = lineNamer(input)
  const path = reviewedPath(input)
  return [
    ...findingsByRules(input, path, at),
    {
      path,
      line: at(3),
      startLine: null,
      severity: 'medium',
      category: 'correctness',
      title: 'Error is swallowed',
      body: 'The exception is caught and dropped, so the caller never learns of the failure.',
      suggestion: null,
      confidence: 0.71,
      ruleName: 'service-defaults:E2',
      requirementRefs: [{ startLine: 1, endLine: 1, checkId: 'E2' }],
      verification: 'insufficient_context',
    },
    {
      path,
      line: at(1),
      startLine: null,
      severity: 'low',
      category: 'readability',
      title: 'Name says little',
      body: 'A name that tells what the value holds reads better here.',
      suggestion: 'total_price = 1',
      confidence: 0.55,
      ruleName: null,
      // As from a simulation without the verifier: the card says that it did not run.
      requirementRefs: null,
      verification: null,
    },
  ]
}

/** `POST /repos/{repoId}/rules-simulations`, for a repository the caller can see. */
export function startMockRulesSimulation(body: unknown): RulesSimulationAccepted {
  const parsed = RulesSimulationInputSchema.safeParse(body)
  if (!parsed.success) {
    throw new ApiError(422, 'Unprocessable Entity', {
      detail: [{ loc: ['body'], msg: 'invalid simulation input', type: 'value_error' }],
    })
  }
  const active = [...simulations.values()].find(isActive)
  if (active) {
    throw new ApiError(409, 'Conflict', { detail: 'active_simulation_exists', id: active.id })
  }
  if (new TextEncoder().encode(parsed.data.content).length > CONTENT_LIMIT_BYTES) {
    throw new ApiError(422, 'Unprocessable Entity', { detail: 'content_too_large' })
  }
  sequence += 1
  const id = `${ID_PREFIX}${sequence.toString(16).padStart(12, '0')}`
  simulations.set(id, { id, input: parsed.data, gets: 0 })
  return { id, status: 'queued' }
}

/** `GET /rules-simulations/{id}`: each answer moves the simulation one step on. */
export function readMockRulesSimulation(id: string): RulesSimulation {
  const simulation = simulations.get(id)
  if (!simulation) {
    throw new ApiError(404, 'Not Found', { detail: 'Not Found' })
  }
  simulation.gets = Math.min(simulation.gets + 1, GETS_TO_FINISH)
  if (simulation.gets === 1) {
    return { id, status: 'queued' }
  }
  if (simulation.gets === 2) {
    return { id, status: 'running' }
  }
  return {
    id,
    status: 'succeeded',
    findings: fixtureFindings(simulation.input),
    tokensIn: 1840,
    tokensOut: 312,
    costUsd: 0.0123,
    stopReason: null,
    context: fixtureContext(simulation.input),
  }
}
