import { describe, expect, it } from 'vitest'

import { disabledRagIndex, type Repository } from '../../../entities/repository'
import {
  applySavedValues,
  buildSettingsPatch,
  formatBranchFilter,
  formatSkipTitleKeywords,
  hasDraftChanges,
  parseBranchFilter,
  parseSkipTitleKeywords,
  toFormValues,
  validateBranchFilterText,
  validateSkipTitleKeywordsText,
  visibleLineNumber,
  type SettingsFormValues,
} from './settingsPatch'

const REPOSITORY: Repository = {
  provider: 'github',
  id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  fullName: 'org/repo',
  url: 'https://github.com/org/repo',
  defaultBranch: 'main',
  enabled: true,
  defaultEngine: 'fast',
  waitForCi: 'auto',
  maxComments: 10,
  reviewEvent: 'COMMENT',
  branchFilter: ['main', 'release/*'],
  skipTitleKeywords: ['WIP:', '[skip review]'],
  severityThreshold: 'all',
  installationAvailable: true,
  ragEnabled: false,
  ragIndex: disabledRagIndex,
}

// The form of REPOSITORY.
const BASELINE: SettingsFormValues = {
  waitForCi: 'auto',
  maxComments: 10,
  reviewEvent: 'COMMENT',
  branchFilter: 'main\nrelease/*',
  skipTitleKeywords: 'WIP:\n[skip review]',
  severityThreshold: 'all',
}

describe('toFormValues', () => {
  it('takes only the fields the form edits, the branch filter one mask per line', () => {
    expect(toFormValues(REPOSITORY)).toStrictEqual({
      waitForCi: 'auto',
      maxComments: 10,
      reviewEvent: 'COMMENT',
      branchFilter: 'main\nrelease/*',
      skipTitleKeywords: 'WIP:\n[skip review]',
      severityThreshold: 'all',
    })
  })

  it('shows an empty filter as an empty text', () => {
    expect(toFormValues({ ...REPOSITORY, branchFilter: [] }).branchFilter).toBe('')
  })

  it('shows empty skipTitleKeywords as an empty text', () => {
    expect(toFormValues({ ...REPOSITORY, skipTitleKeywords: [] }).skipTitleKeywords).toBe('')
  })
})

describe('parseSkipTitleKeywords and formatSkipTitleKeywords', () => {
  it('trims lines, drops blank lines, preserves internal spaces and duplicates', () => {
    expect(parseSkipTitleKeywords('  WIP: \n\n  [skip review]  \r\nwip:\n   \n')).toEqual([
      'WIP:',
      '[skip review]',
      'wip:',
    ])
  })

  it('joins keywords with newlines', () => {
    expect(formatSkipTitleKeywords(['WIP:', '[skip review]'])).toBe('WIP:\n[skip review]')
  })
})

describe('validateSkipTitleKeywordsText', () => {
  it('allows empty text, spaces, brackets, and Unicode keywords', () => {
    expect(validateSkipTitleKeywordsText('')).toBeNull()
    expect(validateSkipTitleKeywordsText('WIP:\n[skip review]\nне ревьюить\n')).toBeNull()
  })

  it('rejects more than 20 keywords', () => {
    const text = Array.from({ length: 21 }, (_, i) => `kw-${String(i)}`).join('\n')
    expect(validateSkipTitleKeywordsText(text)).toBe('Не больше 20 слов или фраз')
  })

  it('enforces the 100-character limit', () => {
    expect(validateSkipTitleKeywordsText('a'.repeat(100))).toBeNull()
    expect(validateSkipTitleKeywordsText('\n' + 'a'.repeat(101))).toBe(
      'Фраза в строке 2 длиннее 100 символов',
    )
  })

  it('rejects control characters, format characters, line separators, and lone surrogates', () => {
    expect(validateSkipTitleKeywordsText('ok\nfoo\tbar')).toBe(
      'Фраза в строке 2 не может содержать управляющие символы',
    )
    expect(validateSkipTitleKeywordsText('foo\u200bbar')).toBe(
      'Фраза в строке 1 не может содержать управляющие символы',
    )
    expect(validateSkipTitleKeywordsText('foo\u2028bar')).toBe(
      'Фраза в строке 1 не может содержать управляющие символы',
    )
    expect(validateSkipTitleKeywordsText('foo\ud800bar')).toBe(
      'Фраза в строке 1 не может содержать управляющие символы',
    )
  })

  it('rejects backticks', () => {
    expect(validateSkipTitleKeywordsText('WIP:\n`skip`')).toBe(
      'Фраза в строке 2 не может содержать обратную кавычку (`)',
    )
  })

  it('rejects case-insensitive duplicates with the visible line number', () => {
    expect(validateSkipTitleKeywordsText('WIP:\n\nwip:')).toBe(
      'Фраза в строке 3 дублирует предыдущую (без учёта регистра)',
    )
  })

  it('checks the trimmed keyword and counts code points, as the API does', () => {
    expect(validateSkipTitleKeywordsText('\tWIP:\ufeff')).toBeNull()
    expect(validateSkipTitleKeywordsText('😀'.repeat(100))).toBeNull()
    expect(validateSkipTitleKeywordsText('😀'.repeat(101))).toBe(
      'Фраза в строке 1 длиннее 100 символов',
    )
  })
})

describe('parseBranchFilter', () => {
  it('trims, drops blank lines and keeps the first of equal masks', () => {
    expect(parseBranchFilter('  main \n\n\t\nrelease/*\r\nmain\n   \nfeat/**  ')).toEqual([
      'main',
      'release/*',
      'feat/**',
    ])
  })

  it('reads an empty or blank text as the empty list', () => {
    expect(parseBranchFilter('')).toEqual([])
    expect(parseBranchFilter(' \n \n')).toEqual([])
  })
})

describe('formatBranchFilter', () => {
  it('writes one mask per line and reads back the same list', () => {
    expect(formatBranchFilter(['main', 'release/*'])).toBe('main\nrelease/*')
    expect(formatBranchFilter([])).toBe('')
    expect(parseBranchFilter(formatBranchFilter(['a', 'b/*', 'c']))).toEqual(['a', 'b/*', 'c'])
  })
})

describe('visibleLineNumber', () => {
  const text = '\n  main \n\nmain\nrelease/*\r\n\n[oops'

  it('names the first visible line of the mask at an index of the cleaned list', () => {
    // The cleaned list is ['main', 'release/*', '[oops'].
    expect(visibleLineNumber(text, 0)).toBe(2)
    expect(visibleLineNumber(text, 1)).toBe(5)
    expect(visibleLineNumber(text, 2)).toBe(7)
  })

  it('falls back to the index plus one when no line matches', () => {
    expect(visibleLineNumber(text, 3)).toBe(4)
    expect(visibleLineNumber('', 0)).toBe(1)
  })
})

describe('validateBranchFilterText', () => {
  it('accepts the empty text and a normal list', () => {
    expect(validateBranchFilterText('')).toBeNull()
    expect(validateBranchFilterText('main\nrelease/*')).toBeNull()
  })

  it('accepts exactly 20 masks of 255 characters', () => {
    const text = Array.from({ length: 20 }, (_, i) => String(i).padEnd(255, 'a')).join('\n')
    expect(validateBranchFilterText(text)).toBeNull()
  })

  it('refuses more than 20 masks', () => {
    const text = Array.from({ length: 21 }, (_, i) => `b${String(i)}`).join('\n')
    expect(validateBranchFilterText(text)).toBe('Не больше 20 масок')
  })

  it('refuses a mask longer than 255 characters and names its line', () => {
    const text = `main\n${'a'.repeat(256)}`
    expect(validateBranchFilterText(text)).toBe('Маска в строке 2 длиннее 255 символов')
  })

  it('counts the length in code points, as the API does: 255 emoji pass, 256 do not', () => {
    expect(validateBranchFilterText('🚀'.repeat(255))).toBeNull()
    expect(validateBranchFilterText('🚀'.repeat(256))).toBe('Маска в строке 1 длиннее 255 символов')
  })

  it('names the visible line when the text has blank lines before the mask', () => {
    const text = `\nmain\n\n${'a'.repeat(256)}`
    expect(validateBranchFilterText(text)).toBe('Маска в строке 4 длиннее 255 символов')
  })

  it('accepts masks with the stars, dots and an emoji the API accepts', () => {
    expect(
      validateBranchFilterText('*\n**\nfeature/**/x\nv1.2\nmain.locked\nuser@x\nfeat/🚀'),
    ).toBeNull()
  })

  it('names the line and the reason of a refused mask', () => {
    expect(validateBranchFilterText('main\nrelease..x')).toBe(
      'Маска в строке 2: «..» и «//» недопустимы',
    )
    expect(validateBranchFilterText('main\nrelease x')).toBe(
      'Маска в строке 2: пробелы и управляющие символы недопустимы',
    )
    expect(validateBranchFilterText('main\n@')).toBe('Маска в строке 2: «@» не может быть маской')
  })

  it('names the visible line when blank lines and a duplicate come before the refused mask', () => {
    // The cleaned list is ['main', 'a..b']: the refused mask is its second, on line 5 of the text.
    expect(validateBranchFilterText('\nmain\n\nmain\n  a..b  ')).toBe(
      'Маска в строке 5: «..» и «//» недопустимы',
    )
  })

  it('names the first refused line in the order of the text', () => {
    expect(validateBranchFilterText('main\nx?y\na..b')).toBe(
      'Маска в строке 2: символы ? [ ] { } ! \\ ~ ^ : недопустимы',
    )
  })

  it('judges the size of the list and of a mask before their syntax', () => {
    const tooMany = ['a..b', ...Array.from({ length: 20 }, (_, i) => `b${String(i)}`)].join('\n')
    expect(validateBranchFilterText(tooMany)).toBe('Не больше 20 масок')
    expect(validateBranchFilterText(`a..b\n${'a'.repeat(256)}`)).toBe(
      'Маска в строке 2 длиннее 255 символов',
    )
  })
})

describe('buildSettingsPatch', () => {
  it('is empty when nothing changed', () => {
    expect(buildSettingsPatch(BASELINE, { ...BASELINE })).toEqual({})
  })

  it('holds only the changed fields', () => {
    expect(buildSettingsPatch(BASELINE, { ...BASELINE, maxComments: 5 })).toEqual({
      maxComments: 5,
    })
    expect(
      buildSettingsPatch(BASELINE, {
        ...BASELINE,
        waitForCi: 'never',
        reviewEvent: 'REQUEST_CHANGES',
      }),
    ).toEqual({ waitForCi: 'never', reviewEvent: 'REQUEST_CHANGES' })
  })

  it('compares against the baseline it is given, not against the first one', () => {
    const saved: SettingsFormValues = { ...BASELINE, maxComments: 5 }
    expect(buildSettingsPatch(saved, { ...saved })).toEqual({})
    expect(buildSettingsPatch(saved, { ...saved, maxComments: 10 })).toEqual({ maxComments: 10 })
  })

  it('does not treat a cleared limit as a change', () => {
    expect(buildSettingsPatch(BASELINE, { ...BASELINE, maxComments: null })).toEqual({})
  })

  it('never produces a defaultEngine key', () => {
    const patch = buildSettingsPatch(BASELINE, {
      ...BASELINE,
      waitForCi: 'always',
      maxComments: 1,
      reviewEvent: 'REQUEST_CHANGES',
    })
    expect(Object.keys(patch).sort()).toEqual(['maxComments', 'reviewEvent', 'waitForCi'])
  })

  describe('branch filter', () => {
    it('is not a change while the masks are the same list', () => {
      expect(
        buildSettingsPatch(BASELINE, {
          ...BASELINE,
          branchFilter: '  main\n\nrelease/*  \nmain',
        }),
      ).toEqual({})
    })

    it('sends the whole new list, normalized', () => {
      expect(
        buildSettingsPatch(BASELINE, {
          ...BASELINE,
          branchFilter: 'main\n release/* \nhotfix/*\nmain',
        }),
      ).toEqual({ branchFilter: ['main', 'release/*', 'hotfix/*'] })
    })

    it('compares the lists element by element, so a reorder is a change', () => {
      expect(
        buildSettingsPatch(BASELINE, {
          ...BASELINE,
          branchFilter: 'release/*\nmain',
        }),
      ).toEqual({ branchFilter: ['release/*', 'main'] })
    })

    it('sends an empty filter as []', () => {
      expect(buildSettingsPatch(BASELINE, { ...BASELINE, branchFilter: '' })).toEqual({
        branchFilter: [],
      })
      expect(buildSettingsPatch(BASELINE, { ...BASELINE, branchFilter: ' \n  ' })).toEqual({
        branchFilter: [],
      })
    })

    it('does not send an empty filter that was already empty', () => {
      const empty: SettingsFormValues = { ...BASELINE, branchFilter: '' }
      expect(buildSettingsPatch(empty, { ...empty, branchFilter: '\n' })).toEqual({})
    })
  })

  describe('skip title keywords', () => {
    it('is not a change while the trimmed list matches', () => {
      expect(
        buildSettingsPatch(BASELINE, {
          ...BASELINE,
          skipTitleKeywords: '  WIP:\n\n[skip review]  ',
        }),
      ).toEqual({})
    })

    it('sends the trimmed list preserving internal spaces', () => {
      expect(
        buildSettingsPatch(BASELINE, {
          ...BASELINE,
          skipTitleKeywords: 'WIP:\n  [do not review]  ',
        }),
      ).toEqual({ skipTitleKeywords: ['WIP:', '[do not review]'] })
    })

    it('sends empty text as []', () => {
      expect(buildSettingsPatch(BASELINE, { ...BASELINE, skipTitleKeywords: '' })).toEqual({
        skipTitleKeywords: [],
      })
    })
  })

  describe('severity threshold', () => {
    it('sends the new wire value', () => {
      expect(buildSettingsPatch(BASELINE, { ...BASELINE, severityThreshold: 'warning' })).toEqual({
        severityThreshold: 'warning',
      })
      expect(buildSettingsPatch(BASELINE, { ...BASELINE, severityThreshold: 'critical' })).toEqual({
        severityThreshold: 'critical',
      })
    })

    it('sends nothing for the value it opened with', () => {
      expect(buildSettingsPatch(BASELINE, { ...BASELINE })).toEqual({})
    })
  })
})

describe('hasDraftChanges', () => {
  it('is false for the values the form opened with', () => {
    expect(hasDraftChanges(BASELINE, { ...BASELINE })).toBe(false)
  })

  it('is true for each field that differs from the baseline', () => {
    expect(hasDraftChanges(BASELINE, { ...BASELINE, waitForCi: 'always' })).toBe(true)
    expect(hasDraftChanges(BASELINE, { ...BASELINE, maxComments: 3 })).toBe(true)
    expect(hasDraftChanges(BASELINE, { ...BASELINE, reviewEvent: 'REQUEST_CHANGES' })).toBe(true)
    expect(hasDraftChanges(BASELINE, { ...BASELINE, branchFilter: 'main' })).toBe(true)
    expect(hasDraftChanges(BASELINE, { ...BASELINE, skipTitleKeywords: 'WIP:' })).toBe(true)
    expect(hasDraftChanges(BASELINE, { ...BASELINE, severityThreshold: 'critical' })).toBe(true)
  })

  it('is true for a cleared limit, which buildSettingsPatch leaves out of the patch', () => {
    const cleared = { ...BASELINE, maxComments: null }
    expect(buildSettingsPatch(BASELINE, cleared)).toEqual({})
    expect(hasDraftChanges(BASELINE, cleared)).toBe(true)
  })

  it('is false for a limit that is cleared in the baseline too', () => {
    const cleared = { ...BASELINE, maxComments: null }
    expect(hasDraftChanges(cleared, { ...cleared })).toBe(false)
  })

  it.each([
    ['a blank line', 'main\nrelease/*\n'],
    ['trailing spaces', 'main\nrelease/*  '],
    ['a repeated mask', 'main\nrelease/*\nmain'],
    ['a space before a mask', ' main\nrelease/*'],
  ])(
    'is true for a branch filter text that differs only by %s, which parses to the same list',
    (_name, text) => {
      const typed = { ...BASELINE, branchFilter: text }
      expect(buildSettingsPatch(BASELINE, typed)).toEqual({})
      expect(hasDraftChanges(BASELINE, typed)).toBe(true)
    },
  )

  it('compares against the baseline it is given', () => {
    const saved = { ...BASELINE, maxComments: 4 }
    expect(hasDraftChanges(saved, { ...BASELINE, maxComments: 4 })).toBe(false)
    expect(hasDraftChanges(BASELINE, { ...BASELINE, maxComments: 4 })).toBe(true)
  })
})

describe('applySavedValues', () => {
  const SAVED: SettingsFormValues = {
    waitForCi: 'never',
    maxComments: 7,
    reviewEvent: 'REQUEST_CHANGES',
    branchFilter: 'main',
    skipTitleKeywords: 'draft:',
    severityThreshold: 'critical',
  }

  it('takes the saved value for every field that still holds what was submitted', () => {
    expect(applySavedValues(BASELINE, { ...BASELINE }, SAVED)).toEqual(SAVED)
  })

  it('keeps the typed value of a field changed while the request ran', () => {
    const current = {
      ...BASELINE,
      maxComments: 5,
      branchFilter: 'main\nrelease/*\n',
      skipTitleKeywords: 'WIP:\n[do not review]',
    }
    expect(applySavedValues(BASELINE, current, SAVED)).toEqual({
      ...SAVED,
      maxComments: 5,
      branchFilter: 'main\nrelease/*\n',
      skipTitleKeywords: 'WIP:\n[do not review]',
    })
  })

  it('compares raw values, so a branch filter text that only reads as the same list is replaced', () => {
    const submitted = { ...BASELINE, branchFilter: 'main\n\nrelease/*  ' }
    expect(applySavedValues(submitted, { ...submitted }, BASELINE).branchFilter).toBe(
      'main\nrelease/*',
    )
  })
})
