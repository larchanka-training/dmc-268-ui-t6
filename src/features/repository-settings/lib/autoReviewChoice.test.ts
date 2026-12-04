import { describe, expect, expectTypeOf, it } from 'vitest'

import type { VcsProvider } from '../../../shared/model/provider'

import {
  autoReviewChoiceSaved,
  autoReviewToggledMessage,
  enableAutoReviewLabel,
  keepAutoReviewOffLabel,
} from './autoReviewChoice'

describe('autoReviewChoice', () => {
  it('requires a provider at every call site', () => {
    expectTypeOf<Parameters<typeof autoReviewChoiceSaved>>().toEqualTypeOf<[boolean, VcsProvider]>()
  })

  it('labels the two GitHub choices, and keeps the pause wording for the others', () => {
    expect(enableAutoReviewLabel('github')).toBe('Включить авто-ревью всех PR')
    expect(keepAutoReviewOffLabel('github')).toBe('Только по лейблу ai-review')
    expect(enableAutoReviewLabel('gitlab')).toBe('Включить авто-ревью')
    expect(keepAutoReviewOffLabel('bitbucket')).toBe('Оставить выключенным')
  })

  it('says that turning auto-review on waits for GitHub App access', () => {
    expect(autoReviewChoiceSaved(true, 'github')).toBe(
      'Выбор сохранён. Авто-ревью включится, когда доступ к GitHub App восстановится.',
    )
  })

  it('says that keeping GitHub off reviews only the label once access is back', () => {
    expect(autoReviewChoiceSaved(false, 'github')).toBe(
      'Выбор сохранён. Когда доступ к GitHub App восстановится, бот будет проверять только PR с лейблом ai-review.',
    )
  })

  it('names the GitHub modes in the toast and keeps the pause toast for the others', () => {
    expect(autoReviewToggledMessage(true, 'github')).toBe('Авто-ревью всех PR включено')
    expect(autoReviewToggledMessage(false, 'github')).toBe(
      'Проверяются только PR с лейблом ai-review',
    )
    expect(autoReviewToggledMessage(true, 'gitlab')).toBe('Автоматическое ревью включено')
    expect(autoReviewToggledMessage(false, 'bitbucket')).toBe('Автоматическое ревью выключено')
  })

  it.each([
    ['gitlab', 'GitLab'],
    ['bitbucket', 'Bitbucket Cloud'],
  ] as const)('names %s access in both saved choices', (provider, access) => {
    expect(autoReviewChoiceSaved(true, provider)).toBe(
      `Выбор сохранён. Авто-ревью включится, когда доступ к ${access} восстановится.`,
    )
    expect(autoReviewChoiceSaved(false, provider)).toBe(
      `Выбор сохранён. Авто-ревью останется выключенным, когда доступ к ${access} восстановится.`,
    )
  })
})
