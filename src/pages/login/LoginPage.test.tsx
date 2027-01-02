// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { STATE_STORAGE_KEY, useAuthStore } from '../../features/auth'
import { useLanguageStore } from '../../features/language'
import { i18n } from '../../shared/i18n'
import { LoginPage } from './LoginPage'

// No @types/node here and Vitest zeroes `.css?raw`: load `fs` untyped to read the real stylesheet.
// Under jsdom `import.meta.url` is not a file URL, so the path is relative to the project root,
// where Vitest runs.
const FS_MODULE = 'node:fs'
const { readFileSync } = (await import(/* @vite-ignore */ FS_MODULE)) as {
  readFileSync: (path: string, encoding: 'utf8') => string
}

describe('LoginPage', () => {
  let queryClient: QueryClient

  beforeEach(async () => {
    localStorage.clear()
    sessionStorage.clear()
    await i18n.changeLanguage('ru')
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    useAuthStore.setState({
      isAuthenticated: false,
      error: null,
    })
  })

  afterEach(async () => {
    cleanup()
    queryClient.clear()
    localStorage.clear()
    sessionStorage.clear()
    await i18n.changeLanguage('ru')
  })

  it('renders login screen title and buttons', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <LoginPage />
      </QueryClientProvider>,
    )
    expect(screen.getByRole('heading', { name: 'Вход в Reviewer' })).toBeDefined()
    expect(screen.getByRole('button', { name: /войти через github/i })).toBeDefined()
    expect(screen.queryByRole('button', { name: /демо-вход/i })).toBeNull()
  })

  it('renders error alert when auth store has an error', () => {
    useAuthStore.setState({ error: () => 'Вход не настроен (VITE_GITHUB_CLIENT_ID)' })
    render(
      <QueryClientProvider client={queryClient}>
        <LoginPage />
      </QueryClientProvider>,
    )
    expect(screen.getByText('Вход не настроен (VITE_GITHUB_CLIENT_ID)')).toBeDefined()
  })

  it('keeps the heading and the actions directly in #login-form, which the glass background measures', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <LoginPage />
      </QueryClientProvider>,
    )
    const form = document.getElementById('login-form')
    expect(form).not.toBeNull()
    expect(screen.getByRole('heading', { name: 'Вход в Reviewer' }).parentElement).toBe(form)
    expect(screen.getByRole('button', { name: /войти через github/i }).closest('#login-form')).toBe(
      form,
    )
  })

  it('switches the interface language in both directions and persists to dmc_language', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <LoginPage />
      </QueryClientProvider>,
    )
    const form = document.getElementById('login-form')
    const group = screen.getByRole('radiogroup', { name: 'Language' })
    const english = screen.getByRole<HTMLInputElement>('radio', { name: 'English' })
    const russian = screen.getByRole<HTMLInputElement>('radio', { name: 'Русский' })

    expect(group.closest('#login-form')).toBe(form)
    expect(russian.checked).toBe(true)
    expect(english.checked).toBe(false)

    fireEvent.click(english)
    expect(screen.getByRole('heading', { name: 'Sign in to Reviewer' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Sign in with GitHub' })).toBeDefined()
    expect(english.checked).toBe(true)
    expect(russian.checked).toBe(false)
    expect(useLanguageStore.getState().language).toBe('en')
    expect(localStorage.getItem('dmc_language')).toBe('en')

    fireEvent.click(russian)
    expect(screen.getByRole('heading', { name: 'Вход в Reviewer' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Войти через GitHub' })).toBeDefined()
    expect(russian.checked).toBe(true)
    expect(english.checked).toBe(false)
    expect(useLanguageStore.getState().language).toBe('ru')
    expect(localStorage.getItem('dmc_language')).toBe('ru')
  })

  it('retranslates an existing auth error immediately when the language changes', async () => {
    sessionStorage.setItem(STATE_STORAGE_KEY, 'good_state')
    await useAuthStore
      .getState()
      .handleCallback('code', 'bad_state')
      .catch(() => undefined)

    render(
      <QueryClientProvider client={queryClient}>
        <LoginPage />
      </QueryClientProvider>,
    )
    expect(
      screen.getByText('Недействительный параметр безопасности state (защита от CSRF)'),
    ).toBeDefined()

    fireEvent.click(screen.getByRole<HTMLInputElement>('radio', { name: 'English' }))
    expect(screen.getByRole('heading', { name: 'Sign in to Reviewer' })).toBeDefined()
    expect(screen.getByText('Invalid security parameter state (CSRF protection)')).toBeDefined()

    fireEvent.click(screen.getByRole<HTMLInputElement>('radio', { name: 'Русский' }))
    expect(
      screen.getByText('Недействительный параметр безопасности state (защита от CSRF)'),
    ).toBeDefined()
  })
})

describe('LoginPage.module.css', () => {
  const css = readFileSync('src/pages/login/LoginPage.module.css', 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')

  function declarations(selector: string): string {
    const start = css.indexOf(`${selector} {`)
    expect(start, selector).toBeGreaterThanOrEqual(0)
    return css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start))
  }

  it('sets the subtitle and the note in the main text colour: the canvas behind them gets bright (DS §3, #239 D2)', () => {
    // `--rv-text-2` measured 1.87-3.80:1 over the bright band of the glass at 1280-1440px.
    expect(declarations('.subtitle, .note')).toContain('color: var(--rv-text);')
  })

  it('fades the sign-in block in with the tokens of the design system', () => {
    expect(declarations('.form')).toContain(
      'animation: form-fade-in var(--rv-motion-fade) var(--rv-ease);',
    )
  })

  it('animates the opacity only: the glass background measures the block every frame', () => {
    expect(css).toContain('@keyframes form-fade-in { from { opacity: 0; } }')
    expect(css).not.toContain('transform')
  })

  it('does not hide the block or block the button while it fades', () => {
    expect(declarations('.form')).not.toMatch(/pointer-events|visibility/)
  })

  it('shows the block at once under reduced motion', () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{ \.form \{ animation: none; \} \}/,
    )
  })
})
