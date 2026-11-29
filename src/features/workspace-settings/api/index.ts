import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { z } from 'zod'

import { AUTH_ME_QUERY_KEY } from '../../../entities/user'
import { ApiError, apiClient } from '../../../shared/api/client'
import { endpoints } from '../../../shared/api/endpoints'
import { DeleteWorkspaceRequestSchema, type DeleteWorkspaceRequest } from '../model/schemas'

const DELETE_WORKSPACE_MUTATION_KEY = ['workspaces', 'delete'] as const

function id(value: string): string {
  return z.uuid().parse(value)
}

export function isWorkspaceNotFound(err: unknown): boolean {
  return err instanceof ApiError && err.status === 404
}

function isAuthMeKey(queryKey: readonly unknown[]): boolean {
  return queryKey[0] === AUTH_ME_QUERY_KEY[0] && queryKey[1] === AUTH_ME_QUERY_KEY[1]
}

function resetClientCacheAfterDeletion(queryClient: QueryClient): void {
  queryClient.removeQueries({ predicate: (query) => !isAuthMeKey(query.queryKey) })
  void queryClient.invalidateQueries({ queryKey: AUTH_ME_QUERY_KEY })
}

export async function deleteWorkspace(
  workspaceId: string,
  input: DeleteWorkspaceRequest,
): Promise<void> {
  const payload = DeleteWorkspaceRequestSchema.parse(input)
  await apiClient<unknown>(endpoints.workspaces.delete(id(workspaceId)), {
    body: payload,
  })
}

export function useDeleteWorkspace() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: DELETE_WORKSPACE_MUTATION_KEY,
    mutationFn: ({
      workspaceId,
      confirmationName,
    }: {
      workspaceId: string
      confirmationName: string
    }) => deleteWorkspace(workspaceId, { confirmation_name: confirmationName }),
    onSuccess: () => {
      resetClientCacheAfterDeletion(queryClient)
    },
    onError: (err) => {
      if (isWorkspaceNotFound(err)) {
        resetClientCacheAfterDeletion(queryClient)
      }
    },
  })
}
