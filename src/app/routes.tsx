import { Suspense } from 'react'
import { Navigate, createBrowserRouter } from 'react-router'

import {
  AppLayoutRoute,
  PageFallback,
  ProtectedLayout,
  RouteErrorFallback,
  RoutedCallbackPage,
  RoutedLoginPage,
  RoutedRepositoriesPage,
  RoutedRepositorySettingsPage,
  RoutedAnalyticsPage,
  RoutedAuditPage,
  RoutedNotFoundPage,
  RoutedPlaygroundPage,
  RoutedReviewRedirectPage,
  RoutedRunDetailPage,
  RoutedRunsPage,
  RoutedWorkspaceSettingsPage,
} from './layouts'

export function createRoutes() {
  return [
    {
      errorElement: <RouteErrorFallback />,
      children: [
        {
          path: '/login',
          element: (
            <Suspense fallback={<PageFallback />}>
              <RoutedLoginPage />
            </Suspense>
          ),
        },
        {
          path: '/auth/callback',
          element: (
            <Suspense fallback={<PageFallback />}>
              <RoutedCallbackPage />
            </Suspense>
          ),
        },
        {
          element: <ProtectedLayout />,
          children: [
            {
              path: '/',
              element: <Navigate replace to="/repositories" />,
            },
            {
              element: <AppLayoutRoute />,
              children: [
                {
                  path: '/repositories',
                  element: <RoutedRepositoriesPage />,
                },
                {
                  path: '/repositories/:repoId/settings',
                  element: <RoutedRepositorySettingsPage />,
                },
                {
                  path: '/runs',
                  element: <RoutedRunsPage />,
                },
                {
                  path: '/runs/:runId',
                  element: <RoutedRunDetailPage />,
                },
                {
                  path: '/audit',
                  element: <RoutedAuditPage />,
                },
                {
                  path: '/analytics',
                  element: <RoutedAnalyticsPage />,
                },
                {
                  path: '/playground',
                  element: <RoutedPlaygroundPage />,
                },
                {
                  path: '/settings',
                  element: <RoutedWorkspaceSettingsPage />,
                },
                {
                  path: '/review',
                  element: (
                    <Suspense fallback={<PageFallback />}>
                      <RoutedReviewRedirectPage />
                    </Suspense>
                  ),
                },
                {
                  path: '*',
                  element: <RoutedNotFoundPage />,
                },
              ],
            },
          ],
        },
      ],
    },
  ]
}

export function createAppRouter() {
  return createBrowserRouter(createRoutes())
}
