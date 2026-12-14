import { z } from 'zod'

// A `.review/rules.md` diagnostic, RULES_FORMAT_SPEC §9 in camelCase; `message` is the server's
// text. The rules status (`entities/repository`, api#150) and `RunSession.policyDiagnostic`
// (`entities/run`, api#204) both take it from here, so neither entity imports the other.
export const RulesDiagnosticSchema = z.object({
  code: z.string().min(1),
  message: z.string(),
  // 1-based position in the file, null when the problem has none.
  line: z.int().nullable(),
  column: z.int().nullable(),
  retryable: z.boolean(),
  limit: z.int().optional(),
  actual: z.int().optional(),
  // True when the server stopped reading the file, so the real value is more than `actual`;
  // absent when `actual` is exact.
  actualIsLowerBound: z.boolean().optional(),
  patternIndex: z.int().optional(),
  // The offending mask, shortened by the server; omitted when the error has none.
  excerpt: z.string().optional(),
})
export type RulesDiagnostic = z.infer<typeof RulesDiagnosticSchema>
