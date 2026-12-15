import { describe, expect, it } from 'vitest'

import type { SimulationFinding } from '../../../entities/review'
import { findingLines } from './findingLines'

function finding(line: number, startLine: number | null = null, path = 'app.py') {
  return {
    path,
    line,
    startLine,
    severity: 'high',
    category: 'security',
    title: 'Title',
    body: 'Body',
    suggestion: null,
    confidence: 0.8,
    ruleName: null,
  } satisfies SimulationFinding
}

// The number of each line in the editor is its place here, counted from 1.
const TWO_HUNKS = [
  'diff --git a/app.py b/app.py', // 1
  'index 111..222 100644', // 2
  '--- a/app.py', // 3
  '+++ b/app.py', // 4
  '@@ -10,3 +10,4 @@ def run():', // 5
  ' context', // 6, new line 10
  '-removed', // 7
  '+added one', // 8, new line 11
  '+added two', // 9, new line 12
  ' context', // 10, new line 13
  '@@ -40,2 +41,2 @@', // 11
  ' context', // 12, new line 41
  '-old', // 13
  '\\ No newline at end of file', // 14
  '+new', // 15, new line 42
  '\\ No newline at end of file', // 16
].join('\n')

const TWO_FILES = [
  '--- a/first.py', // 1
  '+++ b/first.py', // 2
  '@@ -1,2 +1,1 @@', // 3
  '--- a comment that was removed', // 4
  ' one', // 5, new line 1
  '--- a/second.py\t2026-12-01', // 6
  '+++ b/second.py\t2026-12-02', // 7
  '@@ -0,0 +1 @@', // 8
  '+two', // 9, new line 1
].join('\n')

describe('findingLines: code', () => {
  const input = { mode: 'code', content: 'a\nb\nc\nd' } as const

  it('gives the line of each finding, or its range with both ends', () => {
    expect(findingLines([finding(3), finding(4, 2), finding(1, 1)], input)).toEqual([
      [3],
      [2, 3, 4],
      [1],
    ])
  })

  it('leaves out the lines the text does not have', () => {
    expect(findingLines([finding(2_000_000_000, 3), finding(9)], input)).toEqual([[3, 4], []])
  })

  it('takes the line alone when the range starts after it', () => {
    expect(findingLines([finding(2, 4)], input)).toEqual([[2]])
  })
})

describe('findingLines: diff', () => {
  it('finds a line of the new file where the diff shows it', () => {
    const input = { mode: 'diff', content: TWO_HUNKS } as const

    expect(findingLines([finding(10), finding(13, 11), finding(41), finding(42)], input)).toEqual([
      [6],
      [8, 9, 10],
      [12],
      [15],
    ])
  })

  it('has nothing for a line outside the hunks', () => {
    const input = { mode: 'diff', content: TWO_HUNKS } as const

    expect(findingLines([finding(1), finding(14), finding(43)], input)).toEqual([[], [], []])
  })

  it('looks in the file the finding names', () => {
    const input = { mode: 'diff', content: TWO_FILES } as const

    expect(
      findingLines(
        [finding(1, null, 'first.py'), finding(1, null, 'second.py'), finding(1, null, 'x.py')],
        input,
      ),
    ).toEqual([[5], [9], []])
  })

  it('takes the only file of a diff whatever its name, and a diff without file names', () => {
    const named = { mode: 'diff', content: TWO_HUNKS } as const
    const bare = { mode: 'diff', content: '@@ -1 +1,2 @@\n one\n+two' } as const

    expect(findingLines([finding(11, null, 'other.py')], named)).toEqual([[8]])
    expect(findingLines([finding(2)], bare)).toEqual([[3]])
  })

  it('counts an empty line as context: editors trim the space of one', () => {
    const input = { mode: 'diff', content: '@@ -1,2 +1,3 @@\n one\n\n+three' } as const

    expect(findingLines([finding(3)], input)).toEqual([[4]])
  })

  it('ends a hunk shorter than its header says at the next file', () => {
    const content = [
      '+++ b/app.py',
      '@@ -1,9 +1,9 @@',
      ' one',
      'diff --git a/b.py b/b.py',
      '+++ b/b.py',
      '@@ -1 +1 @@',
      '+two',
    ].join('\n')

    expect(
      findingLines([finding(1), finding(2), finding(1, null, 'b.py')], { mode: 'diff', content }),
    ).toEqual([[3], [], [7]])
  })

  it('has nothing for a text that is not a diff', () => {
    expect(findingLines([finding(1)], { mode: 'diff', content: '+added' })).toEqual([[]])
  })
})
