// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import App from './App'
import { createRoutes } from './app/routes'
import { disabledRagIndex } from './entities/repository'
import { setMockAuthAdapter, useAuthStore } from './features/auth'
import { setAccessToken } from './shared/api/client'

describe('App root integration and protected routes', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
    window.history.pushState({}, '', '/')
    setAccessToken(null)
    useAuthStore.setState({
      isAuthenticated: false,
      isLoading: false,
      isInitialized: false,
      error: null,
    })
  })

  afterEach(() => {
    cleanup()
    globalThis.fetch = originalFetch
    setAccessToken(null)
    setMockAuthAdapter(null)
    window.history.pushState({}, '', '/')
    useAuthStore.setState({
      isAuthenticated: false,
      isLoading: false,
      isInitialized: false,
      error: null,
    })
  })

  it('redirects to /login and does not render repositories when refresh fails', async () => {
    // Mock refresh returning 401
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('Unauthorized', {
        status: 401,
        statusText: 'Unauthorized',
      }),
    )

    render(<App />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Вход в Reviewer' })).toBeDefined()
      expect(screen.getByRole('button', { name: /войти через github/i })).toBeDefined()
      // Repositories page content must NOT be rendered
      expect(screen.queryByRole('heading', { name: 'Репозитории' })).toBeNull()
    })
  })

  it('redirects to /login and does not render cabinet when refresh succeeds but GET /api/auth/me returns 500', async () => {
    globalThis.fetch = vi.fn().mockImplementation((url: RequestInfo | URL) => {
      const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url
      if (urlStr.includes('/auth/refresh')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'valid_refresh_token',
              tokenType: 'Bearer',
              expiresIn: 900,
              user: { id: 1, login: 'test', name: 'Test', avatarUrl: null },
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        )
      }
      if (urlStr.includes('/auth/me')) {
        return Promise.resolve(new Response('Server Error', { status: 500 }))
      }
      return Promise.resolve(new Response('{}', { status: 200 }))
    })

    render(<App />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Вход в Reviewer' })).toBeDefined()
      expect(screen.getByRole('button', { name: /войти через github/i })).toBeDefined()
      expect(screen.queryByLabelText('Меню пользователя')).toBeNull()
    })
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
  })

  it('calls GET /api/auth/me exactly once when the cabinet loads after refresh', async () => {
    window.history.pushState({}, '', '/repositories')
    const mockUser = {
      id: 114473628,
      login: 'skvertl',
      name: 'Denis',
      avatarUrl: null,
    }
    const mockRepo = {
      provider: 'github',
      id: 'a1b2c3d4-e5f6-4890-abcd-ef1234567890',
      fullName: 'larchanka-training/dmc-268-ui-t6',
      url: 'https://github.com/larchanka-training/dmc-268-ui-t6',
      defaultBranch: 'main',
      enabled: true,
      defaultEngine: 'fast',
      waitForCi: 'auto',
      maxComments: 10,
      reviewEvent: 'COMMENT',
      branchFilter: [],
      skipTitleKeywords: [],
      severityThreshold: 'all',
      installationAvailable: true,
      ragEnabled: false,
      ragIndex: disabledRagIndex,
    }
    let meCalls = 0

    globalThis.fetch = vi.fn().mockImplementation((url: RequestInfo | URL) => {
      const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url
      if (urlStr.includes('/auth/refresh')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'valid_jwt',
              tokenType: 'Bearer',
              expiresIn: 900,
              user: mockUser,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        )
      }
      if (urlStr.includes('/auth/me')) {
        meCalls += 1
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ...mockUser,
              workspaces: [
                { id: '123e4567-e89b-12d3-a456-426614174000', name: 'ws', installationId: 1 },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        )
      }
      if (urlStr.includes('/repos')) {
        return Promise.resolve(
          new Response(JSON.stringify([mockRepo]), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      return Promise.resolve(new Response('{}', { status: 200 }))
    })

    render(<App />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Репозитории' })).toBeDefined()
    })
    expect(meCalls).toBe(1)
  })

  it('renders repositories when authenticated and navigates to /login after logout', async () => {
    window.history.pushState({}, '', '/repositories')
    const mockUser = {
      id: 114473628,
      login: 'skvertl',
      name: 'Denis',
      avatarUrl: null,
    }

    const mockRepo = {
      provider: 'github',
      id: 'a1b2c3d4-e5f6-4890-abcd-ef1234567890',
      fullName: 'larchanka-training/dmc-268-ui-t6',
      url: 'https://github.com/larchanka-training/dmc-268-ui-t6',
      defaultBranch: 'main',
      enabled: true,
      defaultEngine: 'fast',
      waitForCi: 'auto',
      maxComments: 10,
      reviewEvent: 'COMMENT',
      branchFilter: [],
      skipTitleKeywords: [],
      severityThreshold: 'all',
      installationAvailable: true,
      ragEnabled: false,
      ragIndex: disabledRagIndex,
    }

    // First: refresh returns 200, me returns 200, repos returns 200
    globalThis.fetch = vi.fn().mockImplementation((url: RequestInfo | URL) => {
      const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url
      if (urlStr.includes('/auth/refresh')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'valid_jwt',
              tokenType: 'Bearer',
              expiresIn: 900,
              user: mockUser,
            }),
            {
              status: 200,
              headers: { 'content-type': 'application/json' },
            },
          ),
        )
      }
      if (urlStr.includes('/auth/me')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ...mockUser,
              workspaces: [
                { id: '123e4567-e89b-12d3-a456-426614174000', name: 'ws', installationId: 1 },
              ],
            }),
            {
              status: 200,
              headers: { 'content-type': 'application/json' },
            },
          ),
        )
      }
      if (urlStr.includes('/repos')) {
        return Promise.resolve(
          new Response(JSON.stringify([mockRepo]), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      if (urlStr.includes('/auth/logout')) {
        return Promise.resolve(new Response(null, { status: 204 }))
      }
      return Promise.resolve(new Response('{}', { status: 200 }))
    })

    render(<App />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Репозитории' })).toBeDefined()
      expect(screen.getByText('larchanka-training/dmc-268-ui-t6')).toBeDefined()
    })

    // Now trigger logout
    await act(async () => {
      await useAuthStore.getState().logout()
    })

    await waitFor(() => {
      // User is at login screen
      expect(screen.getByRole('button', { name: /войти через github/i })).toBeDefined()
      // Repositories content is unmounted
      expect(screen.queryByRole('heading', { name: 'Репозитории' })).toBeNull()
    })
  })

  it('recovers via refresh when GET /api/repos returns 401 and keeps user in cabinet', async () => {
    window.history.pushState({}, '', '/repositories')
    const mockUser = {
      id: 114473628,
      login: 'skvertl',
      name: 'Denis',
      avatarUrl: null,
    }

    const mockRepo = {
      provider: 'github',
      id: 'a1b2c3d4-e5f6-4890-abcd-ef1234567890',
      fullName: 'larchanka-training/dmc-268-ui-t6',
      url: 'https://github.com/larchanka-training/dmc-268-ui-t6',
      defaultBranch: 'main',
      enabled: true,
      defaultEngine: 'fast',
      waitForCi: 'auto',
      maxComments: 10,
      reviewEvent: 'COMMENT',
      branchFilter: [],
      skipTitleKeywords: [],
      severityThreshold: 'all',
      installationAvailable: true,
      ragEnabled: false,
      ragIndex: disabledRagIndex,
    }

    let reposCallCount = 0
    let refreshCallCount = 0

    globalThis.fetch = vi.fn().mockImplementation((url: RequestInfo | URL) => {
      const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url
      if (urlStr.includes('/auth/refresh')) {
        refreshCallCount++
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: `jwt_token_version_${refreshCallCount.toString()}`,
              tokenType: 'Bearer',
              expiresIn: 900,
              user: mockUser,
            }),
            {
              status: 200,
              headers: { 'content-type': 'application/json' },
            },
          ),
        )
      }
      if (urlStr.includes('/auth/me')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ...mockUser,
              workspaces: [
                { id: '123e4567-e89b-12d3-a456-426614174000', name: 'ws', installationId: 1 },
              ],
            }),
            {
              status: 200,
              headers: { 'content-type': 'application/json' },
            },
          ),
        )
      }
      if (urlStr.includes('/repos')) {
        reposCallCount++
        // First repos request fails with 401 Unauthorized
        if (reposCallCount === 1) {
          return Promise.resolve(
            new Response('Unauthorized', {
              status: 401,
              statusText: 'Unauthorized',
            }),
          )
        }
        // Retried repos request returns data
        return Promise.resolve(
          new Response(JSON.stringify([mockRepo]), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      return Promise.resolve(new Response('{}', { status: 200 }))
    })

    render(<App />)

    // Wait for repositories list to be displayed after transparent refresh recovery
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Репозитории' })).toBeDefined()
      expect(screen.getByText('larchanka-training/dmc-268-ui-t6')).toBeDefined()
    })

    // User is in cabinet and not redirected to login
    expect(screen.queryByRole('button', { name: /войти через github/i })).toBeNull()
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
    expect(reposCallCount).toBe(2)
  })

  it('preserves sidebar collapsed state across page navigation', async () => {
    window.history.pushState({}, '', '/repositories')
    const mockUser = {
      id: 114473628,
      login: 'skvertl',
      name: 'Denis',
      avatarUrl: null,
      workspaces: [],
    }
    const mockRepo = {
      provider: 'github',
      id: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      fullName: 'larchanka-training/dmc-268-ui-t6',
      url: 'https://github.com/larchanka-training/dmc-268-ui-t6',
      defaultBranch: 'main',
      enabled: true,
      defaultEngine: 'fast',
      waitForCi: 'auto',
      maxComments: 10,
      reviewEvent: 'COMMENT',
      branchFilter: [],
      skipTitleKeywords: [],
      severityThreshold: 'all',
      installationAvailable: true,
      ragEnabled: false,
      ragIndex: disabledRagIndex,
    }

    globalThis.fetch = vi.fn().mockImplementation((url: RequestInfo | URL) => {
      const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url
      if (urlStr.includes('/auth/refresh')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'jwt_token_valid',
              tokenType: 'Bearer',
              expiresIn: 900,
              user: mockUser,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        )
      }
      if (urlStr.includes('/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify(mockUser), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      if (urlStr.includes('/repos')) {
        return Promise.resolve(
          new Response(JSON.stringify([mockRepo]), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      if (urlStr.includes('/runs') && !/\/runs\/[^/?]+/.exec(urlStr)) {
        return Promise.resolve(
          new Response(JSON.stringify({ items: [], nextCursor: null }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      return Promise.resolve(new Response('{}', { status: 200 }))
    })

    const router = createMemoryRouter(createRoutes(), {
      initialEntries: ['/repositories'],
    })

    render(<App router={router} />)

    // Wait for repositories page to load
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Репозитории' })).toBeDefined()
    })

    // Initially menu is expanded, collapse button has aria-label "Свернуть меню"
    const collapseBtn = screen.getByRole('button', { name: 'Свернуть меню' })
    fireEvent.click(collapseBtn)

    // Menu is collapsed, button becomes "Развернуть меню"
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Развернуть меню' })).toBeDefined()
    })

    // Click on "Прогоны" in the sidebar menu
    const runsMenuItem = screen.getByText('Прогоны')
    fireEvent.click(runsMenuItem)

    // Wait for RunsPage to render
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Прогоны' })).toBeDefined()
    })

    // Verify sidebar remains collapsed
    expect(screen.getByRole('button', { name: 'Развернуть меню' })).toBeDefined()
  })

  it('renders error alert in CallbackPage and stays unauthenticated when state parameter is invalid', async () => {
    sessionStorage.clear()
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    window.history.pushState({}, '', '/auth/callback?code=some_oauth_code&state=mismatched_state')

    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('Не удалось войти')).toBeDefined()
      expect(
        screen.getByText(/Недействительный параметр безопасности state \(защита от CSRF\)/i),
      ).toBeDefined()
    })

    expect(useAuthStore.getState().isAuthenticated).toBe(false)
    const callbackCalls = fetchSpy.mock.calls.filter((call) => {
      const url = typeof call[0] === 'string' ? call[0] : call[0] instanceof URL ? call[0].href : ''
      return url.includes('/auth/github/callback')
    })
    expect(callbackCalls).toHaveLength(0)
  })

  it('does not send a second POST /api/auth/refresh after callback navigates to /repositories', async () => {
    sessionStorage.setItem('dmc_auth_oauth_state', 'test_state')
    const mockUser = {
      id: 1,
      login: 'skvertl',
      name: 'Denis',
      avatarUrl: null,
      workspaces: [],
    }

    const mockRepo = {
      provider: 'github',
      id: 'a1b2c3d4-e5f6-4890-abcd-ef1234567890',
      fullName: 'larchanka-training/dmc-268-ui-t6',
      url: 'https://github.com/larchanka-training/dmc-268-ui-t6',
      defaultBranch: 'main',
      enabled: true,
      defaultEngine: 'fast',
      waitForCi: 'auto',
      maxComments: 10,
      reviewEvent: 'COMMENT',
      branchFilter: [],
      skipTitleKeywords: [],
      severityThreshold: 'all',
      installationAvailable: true,
      ragEnabled: false,
      ragIndex: disabledRagIndex,
    }

    let refreshCallCount = 0
    let callbackCallCount = 0

    globalThis.fetch = vi.fn().mockImplementation((url: RequestInfo | URL) => {
      const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.href : ''
      if (urlStr.includes('/auth/github/callback')) {
        callbackCallCount++
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'valid_cb_token',
              tokenType: 'Bearer',
              expiresIn: 900,
              user: mockUser,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        )
      }
      if (urlStr.includes('/auth/refresh')) {
        refreshCallCount++
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'valid_refresh_token',
              tokenType: 'Bearer',
              expiresIn: 900,
              user: mockUser,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        )
      }
      if (urlStr.includes('/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify(mockUser), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      if (urlStr.includes('/repos')) {
        return Promise.resolve(
          new Response(JSON.stringify([mockRepo]), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      return Promise.resolve(new Response('{}', { status: 200 }))
    })

    window.history.pushState({}, '', '/auth/callback?code=mock_code&state=test_state')
    render(<App />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Репозитории' })).toBeDefined()
    })

    expect(callbackCallCount).toBe(1)
    expect(refreshCallCount).toBe(0)
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
  })

  it('redirects to /repositories when loading /login with a valid active session', async () => {
    const mockUser = {
      id: 1,
      login: 'skvertl',
      name: 'Denis',
      avatarUrl: null,
      workspaces: [],
    }

    const mockRepo = {
      provider: 'github',
      id: 'a1b2c3d4-e5f6-4890-abcd-ef1234567890',
      fullName: 'larchanka-training/dmc-268-ui-t6',
      url: 'https://github.com/larchanka-training/dmc-268-ui-t6',
      defaultBranch: 'main',
      enabled: true,
      defaultEngine: 'fast',
      waitForCi: 'auto',
      maxComments: 10,
      reviewEvent: 'COMMENT',
      branchFilter: [],
      skipTitleKeywords: [],
      severityThreshold: 'all',
      installationAvailable: true,
      ragEnabled: false,
      ragIndex: disabledRagIndex,
    }

    globalThis.fetch = vi.fn().mockImplementation((url: RequestInfo | URL) => {
      const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.href : ''
      if (urlStr.includes('/auth/refresh')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'valid_refresh_token',
              tokenType: 'Bearer',
              expiresIn: 900,
              user: mockUser,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        )
      }
      if (urlStr.includes('/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify(mockUser), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      if (urlStr.includes('/repos')) {
        return Promise.resolve(
          new Response(JSON.stringify([mockRepo]), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      return Promise.resolve(new Response('{}', { status: 200 }))
    })

    window.history.pushState({}, '', '/login')
    render(<App />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Репозитории' })).toBeDefined()
    })

    expect(screen.queryByRole('button', { name: /войти через github/i })).toBeNull()
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
  })

  it('does not display mock runs on /runs when USE_MOCKS is not active', async () => {
    const mockUser = {
      id: 114473628,
      login: 'skvertl',
      name: 'Denis',
      avatarUrl: null,
      workspaces: [],
    }

    globalThis.fetch = vi.fn().mockImplementation((url: RequestInfo | URL) => {
      const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url
      if (urlStr.includes('/auth/refresh')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'jwt_token_valid',
              tokenType: 'Bearer',
              expiresIn: 900,
              user: mockUser,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        )
      }
      if (urlStr.includes('/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify(mockUser), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      if (urlStr.includes('/runs') && !/\/runs\/[^/?]+/.exec(urlStr)) {
        return Promise.resolve(
          new Response(JSON.stringify({ items: [], nextCursor: null }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      return Promise.resolve(new Response('{}', { status: 200 }))
    })

    const router = createMemoryRouter(createRoutes(), {
      initialEntries: ['/runs'],
    })

    render(<App router={router} />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Прогоны' })).toBeDefined()
      expect(screen.getByText('Нет прогонов ревью')).toBeDefined()
    })

    expect(screen.queryByText(/feat: add login flow/i)).toBeNull()
  })

  it('navigates from callback error=access_denied back to /login with interactive login screen', async () => {
    window.history.pushState(
      {},
      '',
      '/auth/callback?error=access_denied&error_description=Access+denied',
    )
    render(<App />)

    const backBtn = await screen.findByRole('button', { name: /вернуться к экрану входа/i })
    expect(backBtn).toBeDefined()
    expect(screen.getByText(/доступ отклонён|access denied/i)).toBeDefined()

    fireEvent.click(backBtn)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /войти через github/i })).toBeDefined()
      expect(screen.getByRole('heading', { name: 'Вход в Reviewer' })).toBeDefined()
    })
    expect(useAuthStore.getState().isInitialized).toBe(true)
  })

  it('navigates from callback without code param back to /login with interactive login screen', async () => {
    window.history.pushState({}, '', '/auth/callback')
    render(<App />)

    const backBtn = await screen.findByRole('button', { name: /вернуться к экрану входа/i })
    expect(backBtn).toBeDefined()
    expect(screen.getByText('Отсутствует код авторизации (параметр code не найден)')).toBeDefined()

    fireEvent.click(backBtn)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /войти через github/i })).toBeDefined()
      expect(screen.getByRole('heading', { name: 'Вход в Reviewer' })).toBeDefined()
    })
    expect(useAuthStore.getState().isInitialized).toBe(true)
  })

  it('navigates from callback with mock code to /repositories and renders repository list', async () => {
    setMockAuthAdapter({
      getMockOAuthCode: () => 'mock_code_123',
    })
    window.history.pushState({}, '', '/auth/callback?code=mock_code_123')
    const mockUser = {
      id: 114473628,
      login: 'skvertl',
      name: 'Denis',
      avatarUrl: null,
    }
    const mockRepo = {
      provider: 'github',
      id: 'a1b2c3d4-e5f6-4890-abcd-ef1234567890',
      fullName: 'larchanka-training/dmc-268-ui-t6',
      url: 'https://github.com/larchanka-training/dmc-268-ui-t6',
      defaultBranch: 'main',
      enabled: true,
      defaultEngine: 'fast',
      waitForCi: 'auto',
      maxComments: 10,
      reviewEvent: 'COMMENT',
      branchFilter: [],
      skipTitleKeywords: [],
      severityThreshold: 'all',
      installationAvailable: true,
      ragEnabled: false,
      ragIndex: disabledRagIndex,
    }

    globalThis.fetch = vi.fn().mockImplementation((url: RequestInfo | URL) => {
      const urlStr = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url
      if (urlStr.includes('/auth/github/callback')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              accessToken: 'mock_jwt_token_skvertl_dmc',
              tokenType: 'Bearer',
              expiresIn: 900,
              user: mockUser,
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        )
      }
      if (urlStr.includes('/auth/me')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ...mockUser,
              workspaces: [
                { id: '123e4567-e89b-12d3-a456-426614174000', name: 'ws', installationId: 1 },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        )
      }
      if (urlStr.includes('/repos')) {
        return Promise.resolve(
          new Response(JSON.stringify([mockRepo]), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        )
      }
      return Promise.resolve(new Response('{}', { status: 200 }))
    })

    render(<App />)

    await waitFor(() => {
      expect(screen.getByText('larchanka-training/dmc-268-ui-t6')).toBeDefined()
    })
    expect(useAuthStore.getState().isInitialized).toBe(true)
    expect(useAuthStore.getState().isAuthenticated).toBe(true)
  })
})
