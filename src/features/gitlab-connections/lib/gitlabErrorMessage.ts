import { ZodError } from 'zod'

import { ApiError } from '../../../shared/api/client'
import { i18n } from '../../../shared/i18n'

const INVALID_TOKEN_CODES = new Set(['invalid_token', 'invalid_credential'])

function detailCode(data: unknown): string | null {
  if (typeof data !== 'object' || data === null || !('detail' in data)) return null
  return typeof data.detail === 'string' ? data.detail : null
}

function isRejectedToken(status: number, code: string | null): boolean {
  const rejectedStatus = status === 400 || status === 401 || status === 422
  return rejectedStatus && code !== null && INVALID_TOKEN_CODES.has(code)
}

function apiStatusMessage(status: number): string | null {
  if (status === 401) return i18n.t('gitlab.errors.sessionExpired')
  if (status === 403) return i18n.t('gitlab.errors.forbidden')
  if (status === 404) return i18n.t('gitlab.errors.notFound')
  if (status === 429) return i18n.t('gitlab.errors.rateLimited')
  if (status >= 500) return i18n.t('gitlab.errors.serviceUnavailable')
  return null
}

function validationMessage(status: number): string | null {
  if (status === 400 || status === 422) return i18n.t('gitlab.errors.validation')
  return null
}

function apiErrorMessage(error: ApiError): string {
  const code = detailCode(error.data)
  if (isRejectedToken(error.status, code)) return i18n.t('gitlab.errors.invalidToken')
  return (
    apiStatusMessage(error.status) ??
    validationMessage(error.status) ??
    i18n.t('gitlab.errors.operationFailed')
  )
}

/** Fixed text. Provider bodies and parser output never reach the screen: a token can sit in them. */
export function gitlabErrorMessage(error: unknown): string {
  if (error instanceof ZodError) return i18n.t('gitlab.errors.responseFormat')
  if (error instanceof ApiError) return apiErrorMessage(error)
  if (error instanceof TypeError) return i18n.t('gitlab.errors.network')
  return i18n.t('gitlab.errors.operationFailed')
}
