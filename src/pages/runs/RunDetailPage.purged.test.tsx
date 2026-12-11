// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../shared/config/env', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../shared/config/env')>()
  return {
    ...actual,
    USE_MOCKS: true,
    isMockMode: () => true,
  }
})

import { REVIEW_PURGED_RUN_ID } from '../../app/mocks/mockRunReview'
import { initMockTransport } from '../../app/mocks/mockTransport'
import { useAuthStore } from '../../features/auth'
import { setAccessToken, setMockTransport } from '../../shared/api/client'
import { useDiffViewerStore } from '../../widgets/diff-viewer'
import { useRunInspectorStore } from '../../widgets/run-inspector'
import { RunDetailPage } from './RunDetailPage'

function renderRunDetail(runId: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter([{ path: '/runs/:runId', element: <RunDetailPage /> }], {
    initialEntries: [`/runs/${runId}`],
  })
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

describe('RunDetailPage: purged run (#243)', () => {
  beforeEach(() => {
    localStorage.clear()
    initMockTransport()
    setAccessToken('mock_jwt_token_skvertl_dmc')
    useAuthStore.setState({
      isAuthenticated: true,
      isLoading: false,
      isInitialized: true,
      error: null,
    })
    useDiffViewerStore.setState({ viewType: 'unified' })
    useRunInspectorStore.setState({ expandedKeys: [], selectedActionIndex: null })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    setAccessToken(null)
    setMockTransport(null)
  })

  it('keeps the verdict, counts and findings and shows the notice instead of the diff', async () => {
    const { container } = renderRunDetail(REVIEW_PURGED_RUN_ID)

    expect(await screen.findByText('Дифф удалён как устаревший')).toBeTruthy()
    expect(screen.getByText('Attention')).toBeTruthy()
    expect(screen.getByText('high: 1')).toBeTruthy()
    expect(screen.getByText('medium: 1')).toBeTruthy()
    const outside = screen.getByTestId('findings-outside-diff')
    expect(within(outside).getByText('High: cleanup deletes artifacts still in use')).toBeTruthy()
    expect(within(outside).getByText('Medium: name the retention constant')).toBeTruthy()
    expect(screen.queryByText('Бинарный файл или пустой дифф')).toBeNull()
    expect(container.querySelector('table.diff-unified, table.diff-split')).toBeNull()
  })
})
