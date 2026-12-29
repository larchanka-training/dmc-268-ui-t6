// @vitest-environment jsdom
import { EditorView } from '@codemirror/view'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App } from 'antd'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../shared/config/env', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../shared/config/env')>()
  return { ...actual, USE_MOCKS: true, isMockMode: () => true }
})

import { mockRepositories } from '../../app/mocks/app-state'
import { resetMockRulesSimulations } from '../../app/mocks/mockRulesSimulation'
import { initMockTransport, withMockTransportOverlay } from '../../app/mocks/mockTransport'
import { setMockTransport } from '../../shared/api/client'
import { i18n } from '../../shared/i18n'
import { PLAYGROUND_PRESETS, type PlaygroundPreset } from './model/presets'
import { PlaygroundPage } from './PlaygroundPage'

const [UI_REPO] = mockRepositories
if (!UI_REPO) {
  throw new Error('the playground preset tests expect at least one mock repository')
}
const [SQL_PRESET, ARCH_PRESET, STYLE_PRESET] = PLAYGROUND_PRESETS
if (!SQL_PRESET || !ARCH_PRESET || !STYLE_PRESET) {
  throw new Error('the playground preset tests expect three static presets')
}

const FILE_NAME = 'Имя файла'
const CODE = 'Код'
const RULES_TEXT = 'Текст правил'
const SIMULATE = 'Симулировать ревью'
const REPOSITORY = 'Репозиторий (оплачивает)'

beforeAll(() => {
  Range.prototype.getClientRects = () => Object.assign([], { item: () => null })
  Range.prototype.getBoundingClientRect = () => new DOMRect()
})

beforeEach(() => {
  resetMockRulesSimulations()
  initMockTransport()
})

afterEach(async () => {
  cleanup()
  vi.useRealTimers()
  setMockTransport(null)
  await i18n.changeLanguage('ru')
})

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter(
    [
      {
        path: '/playground',
        element: (
          <QueryClientProvider client={client}>
            <App>
              <PlaygroundPage />
            </App>
          </QueryClientProvider>
        ),
      },
    ],
    { initialEntries: ['/playground'] },
  )
  return render(<RouterProvider router={router} />)
}

function editor(name: string): EditorView {
  const found = EditorView.findFromDOM(screen.getByRole('textbox', { name }))
  if (!found) {
    throw new Error(`no editor ${name}`)
  }
  return found
}

function editorText(name: string): string {
  return editor(name).state.doc.toString()
}

function replaceEditorText(name: string, nextText: string): void {
  const view = editor(name)
  act(() => {
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: nextText },
      selection: { anchor: nextText.length },
      userEvent: 'input.type',
    })
  })
}

async function waitForPageReady(): Promise<void> {
  await screen.findByRole('button', { name: 'Тест на уязвимости (SQL Injection)' })
}

async function clearRepositorySelect(): Promise<void> {
  const select = screen.getByRole('combobox', { name: REPOSITORY }).closest('.ant-select')
  const clearBtn = screen.getByRole('button', { name: 'Clear' })
  fireEvent.mouseDown(clearBtn)
  fireEvent.click(clearBtn)
  await waitFor(() => {
    expect(select?.querySelector('.ant-select-content-has-value')).toBeNull()
  })
}

async function chooseRepository(option: string): Promise<void> {
  fireEvent.mouseDown(screen.getByRole('combobox', { name: REPOSITORY }))
  const item = await waitFor(() => {
    const found = [...document.querySelectorAll('.ant-select-item-option')].find(
      (candidate) =>
        candidate.textContent === option &&
        candidate.closest('.ant-select-dropdown-hidden') === null,
    )
    if (found === undefined) {
      throw new Error(`option ${option} is not rendered`)
    }
    return found
  })
  fireEvent.click(item)
}

const REPOSITORY_REQUIRED_TEXT =
  'Выберите репозиторий, чтобы запустить симуляцию: её оплачивает workspace выбранного репозитория из дневного бюджета.'

// api `e5bd36e0` examples/rules: the text the preset must copy verbatim (ui#240 AC6).
const SECURITY_INJECTION_TEMPLATE = [
  '# Security',
  '',
  '## Injection',
  '',
  'SQL that includes user input must be parameterized. A shell command is built as an',
  'argument list, without a shell. A file path built from user input is resolved and',
  'checked to stay inside its base directory. Report a violation as a security problem.',
].join('\n')

// api `e5bd36e0` examples/rules: the text the preset must copy verbatim (ui#240 AC6).
const FASTAPI_ARCHITECTURE_TEMPLATE = [
  '# Architecture',
  '',
  '## Handlers and the database',
  '',
  'HTTP handlers in `app/api/` only translate requests and responses. They must not',
  'build queries or use an `AsyncSession` themselves: every database read or write',
  'goes through a function in `app/services/`, which owns the session and the',
  'transaction. Report a handler that queries the database directly as a correctness',
  'problem.',
  '',
  '## Errors across layers',
  '',
  'Only `app/api/` knows HTTP. Code in `app/services/` raises its own exceptions, and',
  '`app/api/` maps them to status codes. Report `HTTPException` raised in',
  '`app/services/` as a readability problem: the service then cannot run without HTTP.',
].join('\n')

describe('Playground presets data (#240)', () => {
  it('defines the three examples with non-empty code under 64 KiB and template rules', () => {
    expect(PLAYGROUND_PRESETS.map((p) => p.id)).toEqual([
      'sql-injection',
      'architecture',
      'code-style',
    ])
    for (const preset of PLAYGROUND_PRESETS) {
      expect(preset.path.length).toBeGreaterThan(0)
      expect(preset.code.trim().length).toBeGreaterThan(0)
      expect(new TextEncoder().encode(preset.code).length).toBeLessThan(64 * 1024)
      expect(preset.rulesMd.trim().length).toBeGreaterThan(0)
    }
  })

  it('copies the template rules verbatim', () => {
    const [sql, arch, style] = PLAYGROUND_PRESETS
    expect(sql?.rulesMd).toBe(SECURITY_INJECTION_TEMPLATE)
    expect(arch?.rulesMd).toBe(FASTAPI_ARCHITECTURE_TEMPLATE)
    expect(style?.rulesMd).toMatch(/^# Style\n/)
  })

  it('gives each preset code that breaks a rule it carries', () => {
    const [sql, arch, style] = PLAYGROUND_PRESETS
    expect(sql?.path).toBe('app/services/users.py')
    expect(sql?.code).toContain(
      `query = f"SELECT id, email, role FROM users WHERE email = '{email}'"`,
    )
    expect(arch?.path).toBe('app/api/orders.py')
    expect(arch?.code).toContain(
      'order = await session.scalar(select(Order).where(Order.id == order_id))',
    )
    expect(style?.path).toBe('src/utils/invoice.ts')
    expect(style?.code).toContain('x = x * 0.85')
  })
})

describe('PlaygroundPage: one-click presets (#240)', () => {
  it('shows all three preset names in Russian and English', async () => {
    renderPage()
    await waitForPageReady()

    expect(screen.getByRole('button', { name: 'Тест на уязвимости (SQL Injection)' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Тест на правила архитектуры' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Тест на кодстайл' })).toBeTruthy()

    await act(async () => {
      await i18n.changeLanguage('en')
    })

    expect(screen.getByRole('button', { name: 'SQL Injection vulnerability test' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Architecture rules test' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Code style test' })).toBeTruthy()
  })

  it.each<[string, PlaygroundPreset]>([
    ['Тест на уязвимости (SQL Injection)', SQL_PRESET],
    ['Тест на правила архитектуры', ARCH_PRESET],
    ['Тест на кодстайл', STYLE_PRESET],
  ])(
    'fills editors and runs mock simulation immediately on clicking "%s"',
    async (buttonLabel, preset) => {
      const posted: { path: string; body: unknown }[] = []
      withMockTransportOverlay((endpoint, opts) => {
        if (endpoint.method === 'POST' && endpoint.path.endsWith('/rules-simulations')) {
          posted.push({ path: endpoint.path, body: opts.body })
        }
        return undefined
      })

      renderPage()
      await waitForPageReady()

      fireEvent.click(screen.getByRole('button', { name: buttonLabel }))

      expect(screen.getByLabelText<HTMLInputElement>(FILE_NAME).value).toBe(preset.path)
      expect(editorText(CODE)).toBe(preset.code)
      expect(editorText(RULES_TEXT)).toBe(preset.rulesMd)

      await waitFor(() => {
        expect(posted).toHaveLength(1)
      })
      expect(posted[0]).toEqual({
        path: `/repos/${UI_REPO.id}/rules-simulations`,
        body: {
          mode: 'code',
          path: preset.path,
          content: preset.code,
          rulesMd: preset.rulesMd,
        },
      })

      // Full mock polling completes through queued -> running -> succeeded without a second click.
      expect(await screen.findByRole('list', { name: 'Замечания симуляции' })).toBeTruthy()
      expect(screen.getByText('Query built from user input')).toBeTruthy()
    },
  )

  it('fills editors without starting when no repository is selected and explains workspace billing', async () => {
    const posted: unknown[] = []
    withMockTransportOverlay((endpoint, opts) => {
      if (endpoint.method === 'POST' && endpoint.path.endsWith('/rules-simulations')) {
        posted.push(opts.body)
      }
      return undefined
    })

    renderPage()
    await waitForPageReady()
    await clearRepositorySelect()

    expect(screen.getByText(REPOSITORY_REQUIRED_TEXT)).toBeTruthy()
    expect(screen.getByRole('button', { name: SIMULATE }).hasAttribute('disabled')).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Тест на уязвимости (SQL Injection)' }))

    expect(screen.getByLabelText<HTMLInputElement>(FILE_NAME).value).toBe(SQL_PRESET.path)
    expect(editorText(CODE)).toBe(SQL_PRESET.code)
    expect(editorText(RULES_TEXT)).toBe(SQL_PRESET.rulesMd)
    expect(posted).toHaveLength(0)
    expect(screen.getByText(REPOSITORY_REQUIRED_TEXT)).toBeTruthy()
  })

  it('preserves loaded preset rules when a repository is cleared or selected afterward', async () => {
    renderPage()
    await waitForPageReady()
    await clearRepositorySelect()
    expect(screen.getByText(REPOSITORY_REQUIRED_TEXT)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Тест на уязвимости (SQL Injection)' }))
    expect(editorText(RULES_TEXT)).toBe(SQL_PRESET.rulesMd)

    await chooseRepository(UI_REPO.fullName)

    await waitFor(() => {
      expect(screen.queryByText(REPOSITORY_REQUIRED_TEXT)).toBeNull()
    })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: SIMULATE }).hasAttribute('disabled')).toBe(false)
    })
    expect(editorText(RULES_TEXT)).toBe(SQL_PRESET.rulesMd)

    await clearRepositorySelect()
    expect(screen.getByText(REPOSITORY_REQUIRED_TEXT)).toBeTruthy()
    expect(editorText(RULES_TEXT)).toBe(SQL_PRESET.rulesMd)
  })

  it('disables preset buttons while a simulation is pending, queued, and running', async () => {
    let resolveStart!: (value: { id: string; status: 'queued' }) => void
    let postCount = 0
    let getCount = 0
    withMockTransportOverlay((endpoint) => {
      if (endpoint.method === 'POST' && endpoint.path.endsWith('/rules-simulations')) {
        postCount += 1
        return new Promise((resolve) => {
          resolveStart = resolve
        })
      }
      if (endpoint.method === 'GET' && endpoint.path.startsWith('/rules-simulations/')) {
        getCount += 1
        const id = endpoint.path.replace('/rules-simulations/', '')
        if (getCount === 1) {
          return Promise.resolve({ id, status: 'queued' })
        }
        if (getCount === 2) {
          return Promise.resolve({ id, status: 'running' })
        }
        return Promise.resolve({
          id,
          status: 'succeeded',
          stopReason: null,
          findings: [],
          tokensIn: 100,
          tokensOut: 20,
          costUsd: 0.001,
        })
      }
      return undefined
    })

    renderPage()
    await waitForPageReady()

    const sqlBtn = screen.getByRole('button', { name: 'Тест на уязвимости (SQL Injection)' })
    const archBtn = screen.getByRole('button', { name: 'Тест на правила архитектуры' })
    const styleBtn = screen.getByRole('button', { name: 'Тест на кодстайл' })

    fireEvent.click(sqlBtn)

    await waitFor(() => {
      expect(sqlBtn.hasAttribute('disabled')).toBe(true)
      expect(archBtn.hasAttribute('disabled')).toBe(true)
      expect(styleBtn.hasAttribute('disabled')).toBe(true)
    })

    fireEvent.click(archBtn)
    expect(postCount).toBe(1)

    act(() => {
      resolveStart({ id: '5a5a5a5a-5a5a-4a5a-8a5a-000000000099', status: 'queued' })
    })

    expect(await screen.findByText('Симуляция в очереди…')).toBeTruthy()
    expect(sqlBtn.hasAttribute('disabled')).toBe(true)
    expect(archBtn.hasAttribute('disabled')).toBe(true)
    expect(styleBtn.hasAttribute('disabled')).toBe(true)
    fireEvent.click(archBtn)
    expect(postCount).toBe(1)

    expect(await screen.findByText('Идёт ревью…')).toBeTruthy()
    expect(sqlBtn.hasAttribute('disabled')).toBe(true)
    expect(archBtn.hasAttribute('disabled')).toBe(true)
    expect(styleBtn.hasAttribute('disabled')).toBe(true)
    fireEvent.click(styleBtn)
    expect(postCount).toBe(1)

    expect(await screen.findByText('Замечаний нет')).toBeTruthy()
    await waitFor(() => {
      expect(sqlBtn.hasAttribute('disabled')).toBe(false)
      expect(archBtn.hasAttribute('disabled')).toBe(false)
      expect(styleBtn.hasAttribute('disabled')).toBe(false)
    })
  })

  it('runs custom user rules against the preset code on a follow-up Simulate click', async () => {
    const posted: { rulesMd: string; content: string; path: string }[] = []
    withMockTransportOverlay((endpoint, opts) => {
      if (endpoint.method === 'POST' && endpoint.path.endsWith('/rules-simulations')) {
        posted.push(opts.body as { rulesMd: string; content: string; path: string })
        return Promise.resolve({
          id: `5a5a5a5a-5a5a-4a5a-8a5a-${String(posted.length).padStart(12, '0')}`,
          status: 'queued',
        })
      }
      if (endpoint.method === 'GET' && endpoint.path.startsWith('/rules-simulations/')) {
        return Promise.resolve({
          id: endpoint.path.replace('/rules-simulations/', ''),
          status: 'succeeded',
          stopReason: null,
          findings: [],
          tokensIn: 100,
          tokensOut: 20,
          costUsd: 0.001,
        })
      }
      return undefined
    })

    renderPage()
    await waitForPageReady()

    fireEvent.click(screen.getByRole('button', { name: 'Тест на правила архитектуры' }))
    await screen.findByText('Замечаний нет')
    expect(posted).toHaveLength(1)

    const customRules = '# Custom\n\nReport every `APIRouter` usage as a readability problem.'
    replaceEditorText(RULES_TEXT, customRules)
    fireEvent.click(screen.getByRole('button', { name: SIMULATE }))

    await waitFor(() => {
      expect(posted).toHaveLength(2)
    })
    expect(posted[1]).toEqual({
      mode: 'code',
      path: ARCH_PRESET.path,
      content: ARCH_PRESET.code,
      rulesMd: customRules,
    })
  })
})
