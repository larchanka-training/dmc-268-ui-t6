// @vitest-environment jsdom
import {
  defaultScheduler,
  notifyManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { mockRunsListPage } from '../../app/mocks/mockRunsList.fixture'
import type { RunListPage, RunSession } from '../../entities/run'
import { i18n } from '../../shared/i18n'
import { RunsPage } from './RunsPage'

const API_REPO = 'larchanka-training/dmc-268-api-t6'
const API_REPO_SEARCH = '?repo=larchanka-training%2Fdmc-268-api-t6'
const INFRA_REPO = 'larchanka-training/dmc-268-infra-t6'

type Handler = (url: URL, call: number) => RunListPage | Response

function urlOf(input: Parameters<typeof fetch>[0]): URL {
  const href = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  return new URL(href, 'http://localhost')
}

/** Stands in for the network: `handler` sees the URL the page requested and answers the list. */
function stubFetch(handler: Handler) {
  const fetchMock = vi.fn<typeof fetch>((input) => {
    // The mock has recorded this call already, so the first request is call 1.
    const answer = handler(urlOf(input), fetchMock.mock.calls.length)
    return Promise.resolve(
      answer instanceof Response ? answer : new Response(JSON.stringify(answer), { status: 200 }),
    )
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function requestedUrls(fetchMock: ReturnType<typeof stubFetch>): URL[] {
  return fetchMock.mock.calls.map(([input]) => urlOf(input))
}

function listedRun(index: number): RunSession {
  const run = mockRunsListPage.items[index]
  if (!run) {
    throw new Error(`the fixture has no run ${String(index)}`)
  }
  return run
}

function renderPage(initialEntry = '/runs') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter(
    [
      {
        path: '/runs',
        element: (
          <QueryClientProvider client={client}>
            <RunsPage />
          </QueryClientProvider>
        ),
      },
      {
        path: '/runs/:runId',
        element: <div data-testid="run-detail-route">detail</div>,
      },
      {
        path: '/repositories',
        element: <div data-testid="repositories-route">repositories</div>,
      },
    ],
    { initialEntries: [initialEntry] },
  )
  return { router, ...render(<RouterProvider router={router} />) }
}

/** The link to the run in the first cell of its row. */
function runLink(run: RunSession): HTMLElement {
  const link = screen
    .getAllByRole('link')
    .find((item) => item.getAttribute('href') === `/runs/${run.id}`)
  if (!link) {
    throw new Error(`the page has no link to the run ${run.id}`)
  }
  return link
}

function heading(): HTMLElement {
  return screen.getByRole('heading', { name: 'Прогоны' })
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('RunsPage', () => {
  it('labels a Bitbucket run from the provider field', async () => {
    const run: RunSession = {
      ...listedRun(0),
      provider: 'bitbucket',
      pullRequest: {
        ...listedRun(0).pullRequest,
        provider: 'bitbucket',
        url: 'https://bitbucket.org/team/private-repo/pull-requests/7',
      },
    }
    stubFetch(() => ({ items: [run], nextCursor: null }))
    renderPage()
    expect(await screen.findByText(run.pullRequest.title)).toBeTruthy()
    expect(screen.getByText('Bitbucket')).toBeTruthy()
  })

  it('renders PR rows from the loaded page', async () => {
    stubFetch(() => mockRunsListPage)

    renderPage()

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Прогоны' })).toBeTruthy()
    })

    expect(await screen.findByText('feat: frontend architecture skeleton')).toBeTruthy()
  })

  it('has no Russian text left when the interface is in English', async () => {
    stubFetch(() => mockRunsListPage)
    await i18n.changeLanguage('en')
    try {
      renderPage()
      expect(await screen.findByRole('heading', { name: 'Runs' })).toBeTruthy()
      expect(await screen.findByText('feat: frontend architecture skeleton')).toBeTruthy()
      expect(document.body.textContent).not.toMatch(/[\u0400-\u04FF]/)
    } finally {
      await i18n.changeLanguage('ru')
    }
  })

  it('navigates to /runs/{id} when a table row is clicked', async () => {
    stubFetch(() => mockRunsListPage)

    const demoRun = mockRunsListPage.items.find((run) => run.status === 'succeeded')
    if (!demoRun) {
      throw new Error('fixture must include a succeeded run')
    }
    renderPage()

    await waitFor(() => {
      expect(screen.getByText(demoRun.pullRequest.title)).toBeTruthy()
    })

    fireEvent.click(screen.getByText(demoRun.pullRequest.title))
    expect(await screen.findByTestId('run-detail-route')).toBeTruthy()
  })

  it('gives every run a link, so it opens from the keyboard and in a new tab', async () => {
    const page: RunListPage = { items: mockRunsListPage.items.slice(0, 12), nextCursor: null }
    stubFetch(() => page)

    const demoRun = page.items.find((run) => run.status === 'succeeded')
    if (!demoRun) {
      throw new Error('fixture must include a succeeded run')
    }
    const { router } = renderPage()

    const links = await screen.findAllByRole('link')
    expect(links).toHaveLength(12)
    const link = links.find((item) => item.getAttribute('href') === `/runs/${demoRun.id}`)
    expect(link?.textContent).toBe(`#${String(demoRun.pullRequest.number)}`)

    if (!link) {
      throw new Error('the run has no link')
    }

    // A click with a modifier belongs to the browser (a new tab): this tab stays on the list.
    fireEvent.click(link, { ctrlKey: true })
    expect(router.state.location.pathname).toBe('/runs')

    // A plain click is one navigation, not two: the row leaves it to the link, so one step
    // back returns to the list.
    fireEvent.click(link)
    expect(await screen.findByTestId('run-detail-route')).toBeTruthy()
    await act(async () => {
      await router.navigate(-1)
    })
    expect(router.state.location.pathname).toBe('/runs')
  })

  it('requests only the runs of the repo from the URL', async () => {
    const fetchMock = stubFetch(() => ({ items: [listedRun(0)], nextCursor: null }))

    renderPage(`/runs${API_REPO_SEARCH}`)

    await screen.findByText(listedRun(0).pullRequest.title)
    const [url, ...rest] = requestedUrls(fetchMock)
    expect(rest).toEqual([])
    expect(url?.pathname).toBe('/api/runs')
    expect(url?.searchParams.get('repo')).toBe(API_REPO)
    expect(url?.searchParams.get('limit')).toBe('20')
    expect(url?.searchParams.has('cursor')).toBe(false)
  })

  it('requests every run when the URL has no repo or an unusable one', async () => {
    const fetchMock = stubFetch(() => ({ items: [listedRun(0)], nextCursor: null }))

    renderPage('/runs?repo=')

    await screen.findByText(listedRun(0).pullRequest.title)
    const urls = requestedUrls(fetchMock)
    expect(urls).toHaveLength(1)
    expect(urls[0]?.searchParams.has('repo')).toBe(false)
    expect(screen.queryByRole('button', { name: 'Сбросить фильтр' })).toBeNull()
  })

  it('shows the active filter and resets it', async () => {
    const fetchMock = stubFetch(() => ({ items: [listedRun(0)], nextCursor: null }))

    const { router } = renderPage(`/runs${API_REPO_SEARCH}`)

    await screen.findByText(listedRun(0).pullRequest.title)
    expect(
      screen.getByText(`Pull request'ы репозитория ${API_REPO}`, { exact: false }),
    ).toBeTruthy()
    expect(screen.getByText(API_REPO)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Сбросить фильтр' }))

    await waitFor(() => {
      expect(router.state.location.search).toBe('')
    })
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Сбросить фильтр' })).toBeNull()
    })
    expect(screen.queryByText(API_REPO)).toBeNull()
    const urls = requestedUrls(fetchMock)
    expect(urls[urls.length - 1]?.searchParams.has('repo')).toBe(false)

    // The reset is a navigation: one step back brings the filter back.
    await act(async () => {
      await router.navigate(-1)
    })
    expect(router.state.location.search).toBe(API_REPO_SEARCH)
    expect(await screen.findByRole('button', { name: 'Сбросить фильтр' })).toBeTruthy()
  })

  it('shows a filtered-empty message naming the repo', async () => {
    stubFetch(() => ({ items: [], nextCursor: null }))

    const { router } = renderPage('/runs?repo=larchanka-training%2Fdmc-268-infra-t6')

    expect(await screen.findByText(`Для репозитория ${INFRA_REPO} прогонов ещё нет`)).toBeTruthy()
    expect(screen.queryByText('Нет прогонов ревью')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Показать все прогоны' }))

    await waitFor(() => {
      expect(router.state.location.search).toBe('')
    })
    expect(await screen.findByText('Нет прогонов ревью')).toBeTruthy()
    expect(screen.queryByText(`Для репозитория ${INFRA_REPO} прогонов ещё нет`)).toBeNull()
  })

  it('explains the first review and offers the next step when no filter is set', async () => {
    stubFetch(() => ({ items: [], nextCursor: null }))

    const { router } = renderPage()

    expect(await screen.findByText('Нет прогонов ревью')).toBeTruthy()
    expect(
      screen.getByText(/Если авто-ревью каждого PR выключено, добавьте лейбл ai-review/),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Открыть репозитории' }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/repositories')
    })
    expect(screen.getByTestId('repositories-route')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Показать все прогоны' })).toBeNull()
  })

  it('appends rows on «Показать ещё»', async () => {
    const fetchMock = stubFetch((url) =>
      url.searchParams.get('cursor') === 'cursor-a'
        ? { items: [listedRun(2)], nextCursor: null }
        : { items: [listedRun(0), listedRun(1)], nextCursor: 'cursor-a' },
    )

    renderPage()

    await screen.findByText(listedRun(0).pullRequest.title)
    expect(screen.queryByText(listedRun(2).pullRequest.title)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))

    expect(await screen.findByText(listedRun(2).pullRequest.title)).toBeTruthy()
    expect(screen.getByText(listedRun(0).pullRequest.title)).toBeTruthy()
    expect(screen.getByText(listedRun(1).pullRequest.title)).toBeTruthy()
    // The last page has no cursor: nothing left to load.
    expect(screen.queryByRole('button', { name: 'Показать ещё' })).toBeNull()
    expect(requestedUrls(fetchMock).map((url) => url.searchParams.get('cursor'))).toEqual([
      null,
      'cursor-a',
    ])
  })

  it('shows a run once when two loaded pages both contain it', async () => {
    stubFetch((url) =>
      url.searchParams.get('cursor') === 'cursor-a'
        ? { items: [listedRun(1), listedRun(2)], nextCursor: null }
        : { items: [listedRun(0), listedRun(1)], nextCursor: 'cursor-a' },
    )

    renderPage()

    await screen.findByText(listedRun(0).pullRequest.title)
    fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))
    await screen.findByText(listedRun(2).pullRequest.title)

    expect(screen.getAllByText(listedRun(1).pullRequest.title)).toHaveLength(1)
  })

  it('keeps loaded rows and offers retry when the next page fails', async () => {
    const fetchMock = stubFetch((url, call) => {
      if (url.searchParams.get('cursor') === null) {
        return { items: [listedRun(0), listedRun(1)], nextCursor: 'cursor-a' }
      }
      return call === 2
        ? new Response('{}', { status: 500, statusText: 'Internal Server Error' })
        : { items: [listedRun(2)], nextCursor: null }
    })

    renderPage()

    await screen.findByText(listedRun(0).pullRequest.title)
    fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))

    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText('Не удалось загрузить следующую страницу')).toBeTruthy()
    // The rows of the first page stay on the screen, and the whole-page error is not shown.
    expect(screen.getByText(listedRun(0).pullRequest.title)).toBeTruthy()
    expect(screen.getByText(listedRun(1).pullRequest.title)).toBeTruthy()
    expect(screen.queryByText('Ошибка загрузки')).toBeNull()

    fireEvent.click(within(alert).getByRole('button', { name: 'Повторить' }))

    expect(await screen.findByText(listedRun(2).pullRequest.title)).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(requestedUrls(fetchMock).map((url) => url.searchParams.get('cursor'))).toEqual([
      null,
      'cursor-a',
      'cursor-a',
    ])
  })

  it('shows the load error and no table when the first page fails', async () => {
    stubFetch(() => new Response('{}', { status: 500, statusText: 'Internal Server Error' }))

    renderPage()

    expect(await screen.findByText('Ошибка загрузки')).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })

  describe('focus survives the action', () => {
    it('moves focus to the link of the first new row after «Показать ещё»', async () => {
      stubFetch((url) =>
        url.searchParams.get('cursor') === 'cursor-a'
          ? { items: [listedRun(2), listedRun(3)], nextCursor: null }
          : { items: [listedRun(0), listedRun(1)], nextCursor: 'cursor-a' },
      )
      renderPage()
      await screen.findByText(listedRun(0).pullRequest.title)

      const more = screen.getByRole('button', { name: 'Показать ещё' })
      more.focus()
      fireEvent.click(more)

      await screen.findByText(listedRun(3).pullRequest.title)
      await waitFor(() => {
        expect(document.activeElement).toBe(runLink(listedRun(2)))
      })
    })

    it('moves focus to the first new row when React gets the page before fetchNextPage settles', async () => {
      // The default notifier tells React about a page on a later tick than `fetchNextPage`
      // settles. A synchronous one reverses that: the rows are drawn first, and the focus must
      // not depend on which of the two comes first.
      notifyManager.setScheduler((callback) => {
        callback()
      })
      try {
        stubFetch((url) =>
          url.searchParams.get('cursor') === 'cursor-a'
            ? { items: [listedRun(2), listedRun(3)], nextCursor: null }
            : { items: [listedRun(0), listedRun(1)], nextCursor: 'cursor-a' },
        )
        renderPage()
        await screen.findByText(listedRun(0).pullRequest.title)

        const more = screen.getByRole('button', { name: 'Показать ещё' })
        more.focus()
        fireEvent.click(more)

        await screen.findByText(listedRun(3).pullRequest.title)
        await waitFor(() => {
          expect(document.activeElement).toBe(runLink(listedRun(2)))
        })
      } finally {
        notifyManager.setScheduler(defaultScheduler)
      }
    })

    it('moves no focus for a page of runs that are all shown already, nor on a later refresh', async () => {
      // React gets the page before `fetchNextPage` settles, so the effect sees the mark a page
      // asked for with nothing new in the rows: it must leave the focus where it is.
      notifyManager.setScheduler((callback) => {
        callback()
      })
      try {
        stubFetch((url, call) => {
          if (url.searchParams.get('cursor') === 'cursor-a') {
            return { items: [listedRun(0), listedRun(1)], nextCursor: null }
          }
          return {
            items:
              call > 2 ? [listedRun(4), listedRun(0), listedRun(1)] : [listedRun(0), listedRun(1)],
            nextCursor: 'cursor-a',
          }
        })
        renderPage()
        await screen.findByText(listedRun(0).pullRequest.title)

        fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))
        await waitFor(() => {
          expect(screen.queryByRole('button', { name: 'Показать ещё' })).toBeNull()
        })
        expect(screen.getAllByRole('link', { name: /^#/ })).toHaveLength(2)
        expect(document.activeElement).toBe(document.body)

        // A refresh brings a row the user has not seen. It is not the answer to «Показать ещё».
        heading().focus()
        fireEvent.click(screen.getByRole('button', { name: /Обновить/ }))
        await screen.findByText(listedRun(4).pullRequest.title)

        expect(document.activeElement).toBe(heading())
      } finally {
        notifyManager.setScheduler(defaultScheduler)
      }
    })

    it('moves focus to the first new row while more pages are left', async () => {
      stubFetch((url) => {
        const cursor = url.searchParams.get('cursor')
        if (cursor === 'cursor-b') {
          return { items: [listedRun(4)], nextCursor: null }
        }
        return cursor === 'cursor-a'
          ? { items: [listedRun(2), listedRun(3)], nextCursor: 'cursor-b' }
          : { items: [listedRun(0), listedRun(1)], nextCursor: 'cursor-a' }
      })
      renderPage()
      await screen.findByText(listedRun(0).pullRequest.title)

      fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))
      await waitFor(() => {
        expect(document.activeElement).toBe(runLink(listedRun(2)))
      })

      // The button is still there, and the next page moves focus again.
      fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))
      await waitFor(() => {
        expect(document.activeElement).toBe(runLink(listedRun(4)))
      })
    })

    it('moves focus to the first new row when the retry of a failed page succeeds', async () => {
      stubFetch((url, call) => {
        if (url.searchParams.get('cursor') === null) {
          return { items: [listedRun(0), listedRun(1)], nextCursor: 'cursor-a' }
        }
        return call === 2
          ? new Response('{}', { status: 500, statusText: 'Internal Server Error' })
          : { items: [listedRun(2)], nextCursor: null }
      })
      renderPage()
      await screen.findByText(listedRun(0).pullRequest.title)
      fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))
      const retry = await screen.findByRole('button', { name: 'Повторить' })

      retry.focus()
      fireEvent.click(retry)

      await screen.findByText(listedRun(2).pullRequest.title)
      await waitFor(() => {
        expect(document.activeElement).toBe(runLink(listedRun(2)))
      })
    })

    describe('when the control that asked for a page had the focus', () => {
      const firstPage: RunListPage = { items: [listedRun(0), listedRun(1)], nextCursor: 'cursor-a' }
      const failure = (): Response =>
        new Response('{}', { status: 500, statusText: 'Internal Server Error' })

      /** The page after `firstPage` is held until the test answers it. */
      function holdNextPage() {
        let answer: (response: Response) => void = () => undefined
        const fetchMock = vi.fn<typeof fetch>((input) => {
          if (urlOf(input).searchParams.get('cursor') === 'cursor-a') {
            return new Promise<Response>((resolve) => {
              answer = resolve
            })
          }
          return Promise.resolve(new Response(JSON.stringify(firstPage), { status: 200 }))
        })
        vi.stubGlobal('fetch', fetchMock)
        return {
          fail: () => {
            answer(failure())
          },
          reply: (page: RunListPage) => {
            answer(new Response(JSON.stringify(page), { status: 200 }))
          },
          nextPageAsked: () =>
            waitFor(() => {
              expect(fetchMock).toHaveBeenCalledTimes(2)
            }),
        }
      }

      /** Focuses «Показать ещё» and presses it, as the keyboard does. */
      async function pressMore(): Promise<void> {
        await screen.findByText(listedRun(0).pullRequest.title)
        const more = screen.getByRole('button', { name: 'Показать ещё' })
        more.focus()
        fireEvent.click(more)
      }

      it('moves focus to «Повторить» when the next page fails', async () => {
        stubFetch((url) => (url.searchParams.get('cursor') === null ? firstPage : failure()))
        renderPage()

        await pressMore()

        const retry = await screen.findByRole('button', { name: 'Повторить' })
        await waitFor(() => {
          expect(document.activeElement).toBe(retry)
        })
      })

      it('moves no focus to «Повторить» when «Показать ещё» did not have the focus', async () => {
        const fetchMock = stubFetch((url) =>
          url.searchParams.get('cursor') === null ? firstPage : failure(),
        )
        renderPage()
        await screen.findByText(listedRun(0).pullRequest.title)

        // A click with the mouse: Safari does not focus a button for it.
        fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))

        await screen.findByRole('button', { name: 'Повторить' })
        await act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 20))
        })
        expect(fetchMock).toHaveBeenCalledTimes(2)
        expect(document.activeElement).toBe(document.body)
      })

      it('keeps focus on «Повторить» when the retry fails again', async () => {
        const fetchMock = stubFetch((url) =>
          url.searchParams.get('cursor') === null ? firstPage : failure(),
        )
        renderPage()
        await pressMore()
        const retry = await screen.findByRole('button', { name: 'Повторить' })
        await waitFor(() => {
          expect(document.activeElement).toBe(retry)
        })

        // The focus is on the button already: the keyboard user presses it as it is.
        fireEvent.click(retry)
        await waitFor(() => {
          expect(fetchMock).toHaveBeenCalledTimes(3)
        })
        // Give the second failure the time to reach the page.
        await act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 20))
        })

        expect(screen.getByRole('button', { name: 'Повторить' })).toBe(retry)
        expect(document.activeElement).toBe(retry)
      })

      it('moves focus from «Повторить» to the first new row when the retry succeeds', async () => {
        stubFetch((url, call) => {
          if (url.searchParams.get('cursor') === null) {
            return firstPage
          }
          return call === 2 ? failure() : { items: [listedRun(2), listedRun(3)], nextCursor: null }
        })
        renderPage()
        await pressMore()
        const retry = await screen.findByRole('button', { name: 'Повторить' })
        await waitFor(() => {
          expect(document.activeElement).toBe(retry)
        })

        fireEvent.click(retry)

        await screen.findByText(listedRun(3).pullRequest.title)
        await waitFor(() => {
          expect(document.activeElement).toBe(runLink(listedRun(2)))
        })
      })

      it('moves focus to the heading when the last page is empty', async () => {
        stubFetch((url) =>
          url.searchParams.get('cursor') === null ? firstPage : { items: [], nextCursor: null },
        )
        renderPage()

        await pressMore()

        await waitFor(() => {
          expect(screen.queryByRole('button', { name: 'Показать ещё' })).toBeNull()
        })
        await waitFor(() => {
          expect(document.activeElement).toBe(heading())
        })
      })

      it('moves focus to the heading when the last page holds only runs shown already', async () => {
        stubFetch((url) =>
          url.searchParams.get('cursor') === null
            ? firstPage
            : { items: [listedRun(1), listedRun(0)], nextCursor: null },
        )
        renderPage()

        await pressMore()

        await waitFor(() => {
          expect(screen.queryByRole('button', { name: 'Показать ещё' })).toBeNull()
        })
        await waitFor(() => {
          expect(document.activeElement).toBe(heading())
        })
      })

      it('keeps focus on «Показать ещё» when the page holds only runs shown already and more pages are left', async () => {
        const fetchMock = stubFetch((url) =>
          url.searchParams.get('cursor') === null
            ? firstPage
            : { items: [listedRun(1)], nextCursor: 'cursor-b' },
        )
        renderPage()
        await screen.findByText(listedRun(0).pullRequest.title)
        const more = screen.getByRole('button', { name: 'Показать ещё' })

        await pressMore()
        await waitFor(() => {
          expect(fetchMock).toHaveBeenCalledTimes(2)
        })
        // Give the answer the time to reach the page.
        await act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 20))
        })

        // The button is still there, so the heading has no reason to take the focus from it.
        expect(screen.getAllByRole('link', { name: /^#/ })).toHaveLength(2)
        expect(screen.getByRole('button', { name: 'Показать ещё' })).toBe(more)
        expect(document.activeElement).toBe(more)
      })

      describe('when the retry of a failed page had the focus', () => {
        /** The retry is focused; the page it asks for shows no new run and leaves a next page. */
        async function focusRetryOfFailedPage(): Promise<HTMLElement> {
          stubFetch((url, call) => {
            if (url.searchParams.get('cursor') === null) {
              return firstPage
            }
            return call === 2 ? failure() : { items: [listedRun(1)], nextCursor: 'cursor-b' }
          })
          renderPage()
          await pressMore()
          const retry = await screen.findByRole('button', { name: 'Повторить' })
          await waitFor(() => {
            expect(document.activeElement).toBe(retry)
          })
          return retry
        }

        it('moves focus to «Показать ещё» when the retry brings no new run and more pages are left', async () => {
          const retry = await focusRetryOfFailedPage()

          fireEvent.click(retry)

          // The button of the Alert is gone and a new «Показать ещё» has taken its place.
          const more = await screen.findByRole('button', { name: 'Показать ещё' })
          await waitFor(() => {
            expect(document.activeElement).toBe(more)
          })
          expect(screen.queryByRole('button', { name: 'Повторить' })).toBeNull()
          expect(screen.getAllByRole('link', { name: /^#/ })).toHaveLength(2)
        })

        it('moves focus to «Показать ещё» when React gets the page before fetchNextPage settles', async () => {
          notifyManager.setScheduler((callback) => {
            callback()
          })
          try {
            const retry = await focusRetryOfFailedPage()

            fireEvent.click(retry)

            const more = await screen.findByRole('button', { name: 'Показать ещё' })
            await waitFor(() => {
              expect(document.activeElement).toBe(more)
            })
          } finally {
            notifyManager.setScheduler(defaultScheduler)
          }
        })

        it('leaves the focus where the user moved it while the retry was running', async () => {
          const retry = await focusRetryOfFailedPage()

          fireEvent.click(retry)
          // The user does not wait for the page: Tab takes them on.
          const elsewhere = runLink(listedRun(1))
          elsewhere.focus()

          await screen.findByRole('button', { name: 'Показать ещё' })
          await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 20))
          })
          expect(document.activeElement).toBe(elsewhere)
        })

        it('moves no focus when the retry did not hold it at the click', async () => {
          const retry = await focusRetryOfFailedPage()
          // A click with the mouse: Safari does not focus a button for it.
          retry.blur()
          expect(document.activeElement).toBe(document.body)

          fireEvent.click(retry)

          await screen.findByRole('button', { name: 'Показать ещё' })
          await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 20))
          })
          expect(document.activeElement).toBe(document.body)
        })
      })

      it('leaves the focus where the user moved it when the next page fails', async () => {
        const held = holdNextPage()
        renderPage()
        await pressMore()
        await held.nextPageAsked()

        // The user does not wait for the page: Tab takes them on.
        const elsewhere = runLink(listedRun(1))
        elsewhere.focus()
        held.fail()

        await screen.findByRole('button', { name: 'Повторить' })
        expect(document.activeElement).toBe(elsewhere)
      })

      it('leaves the focus where the user moved it when the last page brings no run', async () => {
        const held = holdNextPage()
        renderPage()
        await pressMore()
        await held.nextPageAsked()

        const elsewhere = runLink(listedRun(1))
        elsewhere.focus()
        held.reply({ items: [], nextCursor: null })

        await waitFor(() => {
          expect(screen.queryByRole('button', { name: 'Показать ещё' })).toBeNull()
        })
        await act(async () => {
          await Promise.resolve()
        })
        expect(document.activeElement).toBe(elsewhere)
      })
    })

    it('does not pull focus back to a row when the loaded pages are refreshed later', async () => {
      stubFetch((url, call) => {
        const refreshed = call > 2
        const first = refreshed
          ? { ...listedRun(0), pullRequest: { ...listedRun(0).pullRequest, title: 'renamed' } }
          : listedRun(0)
        return url.searchParams.get('cursor') === 'cursor-a'
          ? { items: [listedRun(2)], nextCursor: null }
          : { items: [first, listedRun(1)], nextCursor: 'cursor-a' }
      })
      renderPage()
      await screen.findByText(listedRun(0).pullRequest.title)
      fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))
      await waitFor(() => {
        expect(document.activeElement).toBe(runLink(listedRun(2)))
      })

      // The user moves on; a refresh of the pages (an SSE event does the same) changes rows.
      heading().focus()
      // The icon's name leaks into the button's: «reload Обновить».
      fireEvent.click(screen.getByRole('button', { name: /Обновить/ }))
      await screen.findByText('renamed')

      expect(document.activeElement).toBe(heading())
    })

    it('moves focus to the heading after «Сбросить фильтр»', async () => {
      stubFetch(() => ({ items: [listedRun(0)], nextCursor: null }))
      const { router } = renderPage(`/runs${API_REPO_SEARCH}`)
      await screen.findByText(listedRun(0).pullRequest.title)

      const reset = screen.getByRole('button', { name: 'Сбросить фильтр' })
      reset.focus()
      fireEvent.click(reset)

      await waitFor(() => {
        expect(router.state.location.search).toBe('')
      })
      await waitFor(() => {
        expect(screen.queryByRole('button', { name: 'Сбросить фильтр' })).toBeNull()
      })
      expect(document.activeElement).toBe(heading())
    })

    it('keeps focus on the heading when the filter is reset while a page is still loading', async () => {
      let releaseNextPage: () => void = () => undefined
      const respond = (page: RunListPage): Response =>
        new Response(JSON.stringify(page), { status: 200 })
      const fetchMock = vi.fn<typeof fetch>((input) => {
        const url = urlOf(input)
        if (url.searchParams.get('cursor') === 'cursor-a') {
          // The page «Показать ещё» asked for is held until the test lets it go.
          return new Promise<Response>((resolve) => {
            releaseNextPage = () => {
              resolve(respond({ items: [listedRun(2)], nextCursor: null }))
            }
          })
        }
        return Promise.resolve(
          respond(
            url.searchParams.has('repo')
              ? { items: [listedRun(0), listedRun(1)], nextCursor: 'cursor-a' }
              : { items: [listedRun(0), listedRun(3)], nextCursor: null },
          ),
        )
      })
      vi.stubGlobal('fetch', fetchMock)
      renderPage(`/runs${API_REPO_SEARCH}`)
      await screen.findByText(listedRun(0).pullRequest.title)

      fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))
      await waitFor(() => {
        expect(requestedUrls(fetchMock).map((url) => url.searchParams.get('cursor'))).toEqual([
          null,
          'cursor-a',
        ])
      })

      // The user gives up on the filtered list before its next page came; the unfiltered list
      // arrives with a run the filtered one did not have. It is not the answer to the held request.
      fireEvent.click(screen.getByRole('button', { name: 'Сбросить фильтр' }))
      await screen.findByText(listedRun(3).pullRequest.title)
      await act(async () => {
        await Promise.resolve()
      })
      expect(document.activeElement).toBe(heading())

      // The held page of the filtered list is no reason to take the focus either.
      releaseNextPage()
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 20))
      })
      expect(document.activeElement).toBe(heading())
    })

    it('moves focus to the heading after «Показать все прогоны»', async () => {
      stubFetch(() => ({ items: [], nextCursor: null }))
      const { router } = renderPage('/runs?repo=larchanka-training%2Fdmc-268-infra-t6')
      await screen.findByText(`Для репозитория ${INFRA_REPO} прогонов ещё нет`)

      const showAll = screen.getByRole('button', { name: 'Показать все прогоны' })
      showAll.focus()
      fireEvent.click(showAll)

      await waitFor(() => {
        expect(router.state.location.search).toBe('')
      })
      await waitFor(() => {
        expect(screen.queryByRole('button', { name: 'Показать все прогоны' })).toBeNull()
      })
      expect(document.activeElement).toBe(heading())
    })
  })
})

const LIST_REASONS = [
  ['budget_paused', 'Дневной бюджет исчерпан, ревью на паузе.'],
  ['budget_exceeded', 'Превышен лимит стоимости прогона.'],
  ['deadline_exceeded', 'Прогон не уложился в лимит времени.'],
  ['llm_context_overflow', 'PR не помещается в контекст модели.'],
  ['llm_rate_limited', 'Провайдер модели ограничил частоту запросов. Перезапустите прогон позже.'],
  ['verification_budget_exceeded', 'Бюджета недостаточно для обязательной проверки.'],
  ['verification_deadline_exceeded', 'Недостаточно времени для обязательной проверки.'],
  ['verification_context_overflow', 'Обязательные данные проверки не помещаются в контекст.'],
  ['publication_payload_too_large', 'Результат превышает лимит публикации VCS.'],
] as const

function runWithCode(code: string | null, extras: Partial<RunSession> = {}): RunSession {
  return {
    ...listedRun(0),
    errorCode: code,
    status: 'failed',
    ...extras,
  }
}

describe('RunsPage limit reason', () => {
  it.each(LIST_REASONS)('shows the phrase for %s and not the raw code', async (code, phrase) => {
    stubFetch(() => ({ items: [runWithCode(code)], nextCursor: null }))
    renderPage()
    const phraseNode = await screen.findByTestId('run-list-reason')
    expect(phraseNode.textContent).toBe(phrase)
    const row = phraseNode.closest('tr')
    expect(row).not.toBeNull()
    expect(within(row as HTMLElement).queryByText(code)).toBeNull()
  })

  it('adds no phrase for an unknown code or a null error code', async () => {
    stubFetch(() => ({
      items: [
        runWithCode('not_a_limit', { id: '11111111-1111-4111-8111-000000000201' }),
        runWithCode(null, {
          id: '11111111-1111-4111-8111-000000000202',
          pullRequest: {
            ...listedRun(0).pullRequest,
            number: 201,
            title: 'chore: no error code',
          },
        }),
      ],
      nextCursor: null,
    }))
    renderPage()
    expect(await screen.findByText('chore: no error code')).toBeTruthy()
    expect(screen.queryByTestId('run-list-reason')).toBeNull()
    expect(screen.queryByText('not_a_limit')).toBeNull()
  })

  it('keeps the in-progress tag and the summary-only tag', async () => {
    stubFetch(() => mockRunsListPage)
    renderPage()
    expect((await screen.findAllByText('в процессе')).length).toBeGreaterThan(0)
    expect(screen.getByText('summary-only')).toBeTruthy()
  })
})
