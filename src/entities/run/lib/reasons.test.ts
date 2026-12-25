import { afterEach, describe, expect, it } from 'vitest'

import { i18n } from '../../../shared/i18n'
import { en } from '../../../shared/i18n/locales/en'
import { ru } from '../../../shared/i18n/locales/ru'
import { isKnownReasonCode, REASON_CODES, reasonText } from './reasons'

const testLanguage = i18n.language

afterEach(async () => {
  await i18n.changeLanguage(testLanguage)
})

describe('reasonText', () => {
  it.each([
    [
      'bitbucket_fetch_failed',
      'Could not get review data from Bitbucket.',
      'Не удалось получить данные ревью из Bitbucket.',
    ],
    [
      'bitbucket_commit_messages_fetch_failed',
      'Could not get the pull request commit messages from Bitbucket.',
      'Не удалось получить сообщения коммитов PR из Bitbucket.',
    ],
    [
      'bitbucket_source_unavailable',
      'The Bitbucket source fork is unavailable.',
      'Нет доступа к исходному fork-репозиторию Bitbucket.',
    ],
    [
      'bitbucket_review_limit_exceeded',
      'The Bitbucket pull request has too many files for review.',
      'PR Bitbucket превышает лимит файлов для ревью.',
    ],
    [
      'bitbucket_request_budget_exceeded',
      'The Bitbucket request limit for this review was reached.',
      'Лимит запросов к Bitbucket для ревью исчерпан.',
    ],
    [
      'bitbucket_invalid_response',
      'Bitbucket returned invalid review data.',
      'Bitbucket вернул некорректные данные для ревью.',
    ],
    [
      'bitbucket_response_budget_exceeded',
      'The Bitbucket response budget for this run was exhausted.',
      'Исчерпан бюджет ответов Bitbucket для одного прогона.',
    ],
    [
      'bitbucket_engine_unsupported',
      'The selected review engine is not supported for Bitbucket.',
      'Выбранный движок ревью не поддерживается Bitbucket.',
    ],
  ])('explains %s in both languages', async (code, english, russian) => {
    await i18n.changeLanguage('en')
    expect(reasonText(code)).toBe(english)
    await i18n.changeLanguage('ru')
    expect(reasonText(code)).toBe(russian)
  })

  it('reads the English text of a known code', async () => {
    await i18n.changeLanguage('en')
    expect(reasonText('llm_timeout')).toBe(
      'The model did not answer in time. You can restart the run.',
    )
    expect(reasonText('pr_closed')).toBe('The pull request is closed.')
  })

  it('reads the Russian text of a known code, as the api check-run says it', async () => {
    await i18n.changeLanguage('ru')
    expect(reasonText('llm_timeout')).toBe(
      'Модель не ответила вовремя. Прогон можно перезапустить.',
    )
    expect(reasonText('policy_ignore_pattern_invalid')).toBe(
      'В блоке review-ignore недопустимая маска.',
    )
  })

  it('names an unknown code in either language', async () => {
    await i18n.changeLanguage('en')
    expect(reasonText('queue_lost')).toBe('Unknown reason: queue_lost')
    await i18n.changeLanguage('ru')
    expect(reasonText('queue_lost')).toBe('Неизвестная причина: queue_lost')
  })

  it('does not take an object member for a code', async () => {
    await i18n.changeLanguage('en')
    expect(isKnownReasonCode('constructor')).toBe(false)
    expect(reasonText('constructor')).toBe('Unknown reason: constructor')
  })
})

// A hand-kept copy of the errorCode list the api writes to a run, by where it comes from,
// plus the publication codes PIPELINE_SPEC §6 reserves and the Bitbucket codes of api#340.
// None of them may read
// "Unknown reason". A code the api adds later is not caught here: update this list with it.
const API_RUN_CODES = [
  // run_failures.py KNOWN_ERROR_CODES and the RunFailure codes raised directly
  'llm_timeout',
  'llm_rate_limited',
  'llm_payment_required',
  'llm_unavailable',
  'llm_invalid_output',
  'llm_context_overflow',
  'verification_context_overflow',
  'verification_invalid_output',
  'verification_unavailable',
  'verification_budget_exceeded',
  'verification_deadline_exceeded',
  'budget_exceeded',
  'deadline_exceeded',
  'diff_fetch_failed',
  'commit_messages_fetch_failed',
  'github_forbidden',
  'github_publish_failed',
  'pr_base_changed',
  'lease_expired',
  'internal_error',
  // policy_errors.py PolicyErrorCode
  'policy_document_too_large',
  'policy_document_decode_error',
  'policy_document_control_character',
  'policy_document_type_unsupported',
  'policy_ignore_block_duplicate',
  'policy_ignore_block_nested',
  'policy_ignore_block_unclosed',
  'policy_ignore_info_invalid',
  'policy_ignore_pattern_invalid',
  'policy_ignore_limit_exceeded',
  'policy_path_invalid',
  'policy_match_budget_exceeded',
  'policy_prompt_budget_exceeded',
  'policy_access_denied',
  'policy_revision_unavailable',
  'policy_fetch_transient',
  'policy_rate_limited',
  'policy_snapshot_integrity_error',
  'policy_context_violation',
  // publish_run_review.py with the gitlab route
  'gitlab_forbidden',
  'gitlab_publish_failed',
  // publish_run_review.py with the Bitbucket route (api#340)
  'bitbucket_forbidden',
  'bitbucket_publish_failed',
  // run_failures.py and check_runs.py with the Bitbucket route (api#340)
  'bitbucket_fetch_failed',
  'bitbucket_commit_messages_fetch_failed',
  'bitbucket_source_unavailable',
  'bitbucket_review_limit_exceeded',
  'bitbucket_request_budget_exceeded',
  'bitbucket_invalid_response',
  'bitbucket_response_budget_exceeded',
  'bitbucket_engine_unsupported',
  // cancellations: run_failures.cancellation_reason, the run store, rebinding, GitLab connections
  'pr_closed',
  'superseded',
  'cancelled_by_user',
  'installation_unavailable',
  'installation_replaced',
  'installation_revoked',
  'credential_rotated',
  'run_inactive',
  // skips: handle_review_run.py and review_context_stage.py
  'repo_disabled',
  'rule_not_matched',
  'title_keyword_matched',
  'budget_paused',
  'all_changes_ignored',
  'no_changes',
  // reserved by PIPELINE_SPEC §6
  'publication_payload_too_large',
  'publication_outcome_unknown',
  'legacy_publication_unresolved',
  'snapshot_integrity_error',
]

describe('reason dictionaries', () => {
  it.each(API_RUN_CODES)('have a text of their own for the api code %s', async (code) => {
    expect(isKnownReasonCode(code)).toBe(true)
    await i18n.changeLanguage('en')
    expect(reasonText(code)).not.toMatch(/^Unknown reason/)
    await i18n.changeLanguage('ru')
    expect(reasonText(code)).not.toMatch(/^Неизвестная причина/)
  })

  it('cover exactly the maintained api code list', () => {
    expect([...REASON_CODES].sort()).toEqual([...API_RUN_CODES].sort())
  })

  it('have a text for every known code and nothing else but the fallback', () => {
    const expected = [...REASON_CODES, 'unknown'].sort()
    expect(Object.keys(en.reasons).sort()).toEqual(expected)
    expect(Object.keys(ru.reasons).sort()).toEqual(expected)
  })

  it('give each code a text of its own in each language', () => {
    for (const code of REASON_CODES) {
      expect(en.reasons[code]).not.toBe(ru.reasons[code])
      expect(en.reasons[code].length).toBeGreaterThan(0)
      expect(ru.reasons[code].length).toBeGreaterThan(0)
    }
  })

  // Every text is pinned: a changed word shows up in the diff of the snapshot, for review.
  it('keep the reviewed texts in both languages', () => {
    expect({ en: en.reasons, ru: ru.reasons }).toMatchSnapshot()
  })
})
