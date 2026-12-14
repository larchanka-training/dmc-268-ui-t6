import { VCS_ACCESS_NAME, type VcsProvider } from '../../../shared/model/provider'

import { i18n } from '../../../shared/i18n'

// The choice of auto-review while the provider cannot reach the repository (ui#93, D9). The api
// then serves `enabled: false` whatever was stored (api PR #156, SD §6.9), so the UI never shows
// the stored preference; it offers the two values to write and tells which one was saved.
// GitHub off means the `ai-review` label (ui#183). GitLab and Bitbucket do not use that label.

function isGithub(provider: VcsProvider): boolean {
  return provider === 'github'
}

/** The switch title. On GitHub it names auto-review of every pull request. */
export function autoReviewTitle(provider: VcsProvider): string {
  return isGithub(provider)
    ? i18n.t('settings.autoReview.titleGithub')
    : i18n.t('settings.autoReview.titleOther')
}

/**
 * The line under the switch (`aria-describedby`). GitHub names the two modes. The model budget
 * is `autoReviewInfo`. Other providers do not mention the label.
 */
export function autoReviewHint(provider: VcsProvider): string {
  return isGithub(provider)
    ? i18n.t('settings.autoReview.shortHintGithub')
    : i18n.t('settings.autoReview.hintOther')
}

/** Extra detail for the info button. GitHub only: the line already states both modes. */
export function autoReviewInfo(provider: VcsProvider): string | null {
  return isGithub(provider) ? i18n.t('settings.autoReview.hintGithub') : null
}

export function autoReviewInfoLabel(): string {
  return i18n.t('settings.autoReview.infoLabel')
}

/** Writes `enabled: true`. On GitHub that is auto-review of every pull request. */
export function enableAutoReviewLabel(provider: VcsProvider): string {
  return isGithub(provider)
    ? i18n.t('settings.autoReview.enableGithub')
    : i18n.t('settings.autoReview.enableOther')
}

/** Writes `enabled: false`. On GitHub that keeps the `ai-review` label as the trigger. */
export function keepAutoReviewOffLabel(provider: VcsProvider): string {
  return isGithub(provider)
    ? i18n.t('settings.autoReview.keepOffGithub')
    : i18n.t('settings.autoReview.keepOffOther')
}

/** The message for a choice the server saved while the provider cannot reach the repository. */
export function autoReviewChoiceSaved(enabled: boolean, provider: VcsProvider): string {
  const accessName = VCS_ACCESS_NAME[provider]
  if (!enabled && isGithub(provider)) {
    return i18n.t('settings.autoReview.savedOffGithub', { accessName })
  }
  if (!enabled) {
    return i18n.t('settings.autoReview.savedOffOther', { accessName })
  }
  return i18n.t('settings.autoReview.savedOn', { accessName })
}

/** The toast after a toggle the server applied, when the provider can reach the repository. */
export function autoReviewToggledMessage(enabled: boolean, provider: VcsProvider): string {
  if (isGithub(provider)) {
    return enabled
      ? i18n.t('settings.autoReview.onGithub')
      : i18n.t('settings.autoReview.offGithub')
  }
  return enabled ? i18n.t('settings.autoReview.onOther') : i18n.t('settings.autoReview.offOther')
}
