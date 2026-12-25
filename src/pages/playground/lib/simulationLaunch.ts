import type { RulesSimulationInput } from '../../../entities/review'

/** The simulation the playground follows. */
export interface SimulationLaunch {
  id: string
  /** The repository that pays, as it was when sent; null for one taken over from a `409`. */
  repositoryName: string | null
  /** What was sent; null for one taken over from a `409`, whose code and rules are not known. */
  input: RulesSimulationInput | null
}
