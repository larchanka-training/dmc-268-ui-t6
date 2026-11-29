import { describe, expect, it } from 'vitest'
import { ZodError } from 'zod'

import { runDetailLoadMessage, runDiffLoadMessage } from './runLoadErrors'

describe('run load error messages', () => {
  it('maps ZodError on run detail to a Russian schema message', () => {
    expect(runDetailLoadMessage(new ZodError([]))).toBe('Ответ сервера не прошёл проверку схемы')
  })

  it('maps ZodError on diff to a Russian schema message', () => {
    expect(runDiffLoadMessage(new ZodError([]))).toBe('Дифф: некорректный ответ сервера')
  })
})
