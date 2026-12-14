/**
 * Static one-click examples for the rules playground (ui#240).
 *
 * Keeps CodeMirror out of this module so the lazy chunk boundary holds (`verify:prod-bundle`).
 * Rule texts for `sql-injection` and `architecture` are copied verbatim from the api repository's
 * `examples/rules/` templates (`security-baseline` and `python-fastapi`, api#536). `code-style`
 * has no matching template in `examples/rules/`, so its rules follow `RULES_FORMAT_SPEC.md`.
 */

export type PlaygroundPresetId = 'sql-injection' | 'architecture' | 'code-style'

export type PlaygroundPresetTitleKey =
  | 'playground.presets.sqlInjection'
  | 'playground.presets.architecture'
  | 'playground.presets.codeStyle'

export interface PlaygroundPreset {
  readonly id: PlaygroundPresetId
  readonly titleKey: PlaygroundPresetTitleKey
  readonly mode: 'code'
  readonly path: string
  readonly code: string
  readonly rulesMd: string
}

// Verbatim `# Security` + `## Injection` from api `examples/rules/security-baseline/.review/rules.md`.
const SQL_INJECTION_RULES = `# Security

## Injection

SQL that includes user input must be parameterized. A shell command is built as an
argument list, without a shell. A file path built from user input is resolved and
checked to stay inside its base directory. Report a violation as a security problem.`

const SQL_INJECTION_CODE = `import sqlite3


def find_user_by_email(conn: sqlite3.Connection, email: str) -> tuple[int, str, str] | None:
    cursor = conn.cursor()
    query = f"SELECT id, email, role FROM users WHERE email = '{email}'"
    cursor.execute(query)
    return cursor.fetchone()
`

// Verbatim `# Architecture` from api `examples/rules/python-fastapi/.review/rules.md`.
const ARCHITECTURE_RULES = `# Architecture

## Handlers and the database

HTTP handlers in \`app/api/\` only translate requests and responses. They must not
build queries or use an \`AsyncSession\` themselves: every database read or write
goes through a function in \`app/services/\`, which owns the session and the
transaction. Report a handler that queries the database directly as a correctness
problem.

## Errors across layers

Only \`app/api/\` knows HTTP. Code in \`app/services/\` raises its own exceptions, and
\`app/api/\` maps them to status codes. Report \`HTTPException\` raised in
\`app/services/\` as a readability problem: the service then cannot run without HTTP.`

const ARCHITECTURE_CODE = `from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.models import Order

router = APIRouter()


@router.get("/orders/{order_id}")
async def get_order(order_id: int, session: AsyncSession = Depends(get_session)) -> dict[str, object]:
    order = await session.scalar(select(Order).where(Order.id == order_id))
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return {"id": order.id, "total": order.total}
`

// No code-style template exists in api `examples/rules/`; authored to RULES_FORMAT_SPEC.md `# Style`.
const CODE_STYLE_RULES = `# Style

## Naming and magic numbers

Use descriptive variable and parameter names instead of single-letter or cryptic
abbreviations (\`d\`, \`x\`, \`tmp\`). Extract unnamed numeric constants (such as tax
rates, fees or thresholds) into named constants. Report a violation as a
readability problem.

## Return types and nesting

Exported functions declare an explicit return type and avoid deep nesting via early
returns. Report a violation as a readability problem.`

const CODE_STYLE_CODE = `export function calc(d: { p: number; q: number; vip: boolean }) {
  let x = d.p * d.q
  if (x > 0) {
    if (d.vip) {
      if (x > 500) {
        x = x * 0.85
      } else {
        x = x * 0.92
      }
    }
    return x * 1.2
  }
  return 0
}
`

export const PLAYGROUND_PRESETS: readonly PlaygroundPreset[] = [
  {
    id: 'sql-injection',
    titleKey: 'playground.presets.sqlInjection',
    mode: 'code',
    path: 'app/services/users.py',
    code: SQL_INJECTION_CODE,
    rulesMd: SQL_INJECTION_RULES,
  },
  {
    id: 'architecture',
    titleKey: 'playground.presets.architecture',
    mode: 'code',
    path: 'app/api/orders.py',
    code: ARCHITECTURE_CODE,
    rulesMd: ARCHITECTURE_RULES,
  },
  {
    id: 'code-style',
    titleKey: 'playground.presets.codeStyle',
    mode: 'code',
    path: 'src/utils/invoice.ts',
    code: CODE_STYLE_CODE,
    rulesMd: CODE_STYLE_RULES,
  },
]
