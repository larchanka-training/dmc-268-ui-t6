// @vitest-environment jsdom
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App, ConfigProvider } from 'antd'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router'

vi.mock('../shared/config/env', () => ({
  USE_MOCKS: true,
  isMockMode: () => true,
  env: { VITE_USE_MOCKS: true },
  API_BASE_URL: '/api',
  GITHUB_CLIENT_ID: '',
  GITHUB_APP_SLUG: '',
}))

import { AUTH_ME_QUERY_KEY, MeSchema } from '../entities/user'
import { useAuthStore } from '../features/auth'
import { useCurrentWorkspace } from '../features/workspace'
import { WorkspaceSettingsPage } from '../pages/settings/WorkspaceSettingsPage'
import { apiClient, ApiError, setAccessToken, setMockTransport } from '../shared/api/client'
import { endpoints } from '../shared/api/endpoints'
import { initMockTransport } from './mocks/mockTransport'

function RepositoriesStub() {
  const { current, workspaces } = useCurrentWorkspace()
  return (
    <div>
      <h1>Repositories</h1>
      <div data-testid="ws-count">{workspaces.length}</div>
      <div data-testid="ws-current">{current?.name ?? 'none'}</div>
    </div>
  )
}

function SettingsHarness() {
  useQuery({
    queryKey: AUTH_ME_QUERY_KEY,
    queryFn: async () => MeSchema.parse(await apiClient(endpoints.auth.me())),
  })
  return <WorkspaceSettingsPage />
}

function renderDeletionApp(client: QueryClient) {
  const router = createMemoryRouter(
    [
      { path: '/settings', element: <SettingsHarness /> },
      { path: '/repositories', element: <RepositoriesStub /> },
    ],
    { initialEntries: ['/settings'] },
  )
  render(
    <ConfigProvider theme={{ token: { motion: false } }}>
      <QueryClientProvider client={client}>
        <App>
          <RouterProvider router={router} />
        </App>
      </QueryClientProvider>
    </ConfigProvider>,
  )
  return router
}

describe('Workspace deletion end-to-end with mockTransport', () => {
  afterEach(() => {
    cleanup()
    localStorage.clear()
    setMockTransport(null)
    setAccessToken(null)
    useAuthStore.setState({ isAuthenticated: false, isLoading: false, isInitialized: false })
  })

  it('deletes owner workspace via mockTransport, resets cache, switches current workspace and navigates to /repositories', async () => {
    localStorage.clear()
    initMockTransport()
    setAccessToken('mock-token')
    useAuthStore.setState({ isAuthenticated: true, isLoading: false, isInitialized: true })

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    client.setQueryData(['repositories'], [{ id: 'stale' }])

    const router = renderDeletionApp(client)

    expect(await screen.findByText('larchanka-training')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Удалить этот воркспейс' }))

    const input = await screen.findByPlaceholderText('larchanka-training')
    fireEvent.change(input, { target: { value: 'larchanka-training' } })
    fireEvent.click(
      screen.getByRole('button', { name: 'Я понимаю последствия, удалить воркспейс' }),
    )

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/repositories')
      expect(screen.getByTestId('ws-current').textContent).toBe('dmc-team-admin')
      expect(client.getQueryData(['repositories'])).toBeUndefined()
    })
  })

  it('navigates to /repositories with no current workspace when the last workspace is deleted', async () => {
    let deleted = false
    const singleWorkspace = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'solo-ws',
      installationId: 77,
      role: 'owner',
    }
    setMockTransport((endpoint) => {
      if (endpoint.path === '/auth/me') {
        return {
          id: 1,
          login: 'owner',
          name: 'Owner',
          avatarUrl: null,
          workspaces: deleted ? [] : [singleWorkspace],
        }
      }
      if (endpoint.path === `/workspaces/${singleWorkspace.id}` && endpoint.method === 'DELETE') {
        deleted = true
        return null
      }
      throw new ApiError(404, 'Not Found', null)
    })
    setAccessToken('mock-token')
    useAuthStore.setState({ isAuthenticated: true, isLoading: false, isInitialized: true })

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    const router = renderDeletionApp(client)

    expect(await screen.findByText('solo-ws')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Удалить этот воркспейс' }))
    const input = await screen.findByPlaceholderText('solo-ws')
    fireEvent.change(input, { target: { value: 'solo-ws' } })
    fireEvent.click(
      screen.getByRole('button', { name: 'Я понимаю последствия, удалить воркспейс' }),
    )

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/repositories')
      expect(screen.getByTestId('ws-count').textContent).toBe('0')
      expect(screen.getByTestId('ws-current').textContent).toBe('none')
    })
  })

  it('refreshes AUTH_ME_QUERY_KEY and navigates to /repositories when repeated DELETE responds 404', async () => {
    let deleteAttempts = 0
    const ws1 = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'already-gone-ws',
      installationId: 77,
      role: 'owner',
    }
    const ws2 = {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'remaining-ws',
      installationId: 78,
      role: 'member',
    }
    setMockTransport((endpoint) => {
      if (endpoint.path === '/auth/me') {
        return {
          id: 1,
          login: 'owner',
          name: 'Owner',
          avatarUrl: null,
          workspaces: deleteAttempts > 0 ? [ws2] : [ws1, ws2],
        }
      }
      if (endpoint.path === `/workspaces/${ws1.id}` && endpoint.method === 'DELETE') {
        deleteAttempts += 1
        throw new ApiError(404, 'Not Found', { detail: 'workspace not found' })
      }
      throw new ApiError(404, 'Not Found', null)
    })
    setAccessToken('mock-token')
    useAuthStore.setState({ isAuthenticated: true, isLoading: false, isInitialized: true })

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    const router = renderDeletionApp(client)

    expect(await screen.findByText('already-gone-ws')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Удалить этот воркспейс' }))
    const input = await screen.findByPlaceholderText('already-gone-ws')
    fireEvent.change(input, { target: { value: 'already-gone-ws' } })
    fireEvent.click(
      screen.getByRole('button', { name: 'Я понимаю последствия, удалить воркспейс' }),
    )

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/repositories')
      expect(screen.getByTestId('ws-current').textContent).toBe('remaining-ws')
    })
  })
})
