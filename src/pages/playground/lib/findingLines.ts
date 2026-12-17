import type { RulesSimulationInput, SimulationFinding } from '../../../entities/review'

/** One file of a diff: a line of its new side → the line of the diff text that shows it. */
interface DiffFile {
  path: string | null
  newSide: Map<number, number>
}

/** What is left of a hunk, by the counts of its header. */
interface Hunk {
  oldLeft: number
  newLeft: number
  newLine: number
}

const FILE_HEADER = /^\+\+\+ (?:b\/)?([^\t]+)/
const HUNK_HEADER = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/

function openHunk(text: string): Hunk | null {
  const header = HUNK_HEADER.exec(text)
  return header === null
    ? null
    : {
        oldLeft: Number(header[1] ?? 1),
        newLine: Number(header[2]),
        newLeft: Number(header[3] ?? 1),
      }
}

/**
 * Takes one line of the diff text as a line of the hunk; false when the hunk is over. The counts of
 * the header end it, not the look of the line: a removed `-- a/x` reads `--- a/x`, as a file header.
 */
function takeLine(hunk: Hunk, file: DiffFile, text: string, textLine: number): boolean {
  const sign = text.charAt(0)
  if (sign === '\\') {
    return true
  }
  if ((hunk.oldLeft <= 0 && hunk.newLeft <= 0) || !['', ' ', '+', '-'].includes(sign)) {
    return false
  }
  if (sign !== '+') {
    hunk.oldLeft -= 1
  }
  if (sign !== '-') {
    hunk.newLeft -= 1
    file.newSide.set(hunk.newLine, textLine)
    hunk.newLine += 1
  }
  return true
}

function diffFiles(diff: string): DiffFile[] {
  const files: DiffFile[] = []
  const open = (path: string | null): DiffFile => {
    const file = { path, newSide: new Map<number, number>() }
    files.push(file)
    return file
  }
  let file: DiffFile | null = null
  let hunk: Hunk | null = null
  for (const [index, text] of diff.split('\n').entries()) {
    if (hunk !== null && file !== null && takeLine(hunk, file, text, index + 1)) {
      continue
    }
    const path = FILE_HEADER.exec(text)?.[1]
    if (path !== undefined) {
      file = open(path)
    }
    hunk = openHunk(text)
    if (hunk !== null) {
      file ??= open(null)
    }
  }
  return files
}

/** Pasted code is one file, each line of which is its own line. */
function codeFile(code: string): DiffFile {
  return {
    path: null,
    newSide: new Map(code.split('\n').map((_, index) => [index + 1, index + 1])),
  }
}

/**
 * The lines of the code editor each finding is about, in the order of the findings; none for a
 * finding the sent text does not show. A line of a finding is a line of the code or, for a diff, of
 * the new file, while the editor holds the diff itself.
 */
export function findingLines(
  findings: readonly SimulationFinding[],
  input: Pick<RulesSimulationInput, 'mode' | 'content'>,
): number[][] {
  const files = input.mode === 'diff' ? diffFiles(input.content) : [codeFile(input.content)]
  const only = files.length === 1 ? files[0] : undefined
  return findings.map(({ path, line, startLine }) => {
    const file = files.find((item) => item.path === path) ?? only
    const first = Math.min(startLine ?? line, line)
    return [...(file?.newSide ?? [])]
      .filter(([newLine]) => newLine >= first && newLine <= line)
      .map(([, textLine]) => textLine)
  })
}
