import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, List, Modal, Typography } from 'antd'
import { useCallback, useRef, type FC, type RefObject } from 'react'

import { ApiError } from '../../../shared/api/client'
import { useTranslation } from '../../../shared/i18n'
import { formatLocalDateTime } from '../../../shared/lib/formatLocalDateTime'
import { useDisabledButtonClass } from '../../../shared/ui'
import {
  AGENT_TOKENS_QUERY_KEY,
  listAgentTokens,
  revokeAgentToken,
  type AgentToken,
} from '../api/agentTokens'

interface AgentTokensDialogProps {
  onClose: () => void
}

interface TokenRowProps {
  token: AgentToken
  pending: boolean
  loading: boolean
  disabledButtonClass: string | undefined
  onConfirmRevoke: (tokenId: string) => void
}

const TokenRow: FC<TokenRowProps> = ({
  token,
  pending,
  loading,
  disabledButtonClass,
  onConfirmRevoke,
}) => {
  const { t } = useTranslation()
  return (
    <List.Item
      actions={[
        <Button
          key="revoke"
          danger
          aria-disabled={pending ? true : undefined}
          className={pending ? disabledButtonClass : undefined}
          loading={loading}
          onClick={
            pending
              ? undefined
              : () => {
                  onConfirmRevoke(token.id)
                }
          }
        >
          {t('layout.userMenu.agentTokens.revoke')}
        </Button>,
      ]}
    >
      <List.Item.Meta
        title={token.repository}
        description={
          <div>
            <Typography.Text code>{token.id}</Typography.Text>
            <br />
            <Typography.Text type="secondary">
              {t('layout.userMenu.agentTokens.expires', {
                date: formatLocalDateTime(token.expiresAt),
              })}
            </Typography.Text>
          </div>
        }
      />
    </List.Item>
  )
}

function useRevokeConfirmation(
  modal: ReturnType<typeof Modal.useModal>[0],
  focusContentRef: RefObject<HTMLDivElement | null>,
  onRevoke: (tokenId: string) => void,
) {
  const { t } = useTranslation()
  return useCallback(
    (tokenId: string) => {
      modal.confirm({
        title: t('layout.userMenu.agentTokens.confirm'),
        afterClose: () => {
          window.setTimeout(() => {
            if (!focusContentRef.current?.contains(document.activeElement))
              focusContentRef.current?.focus()
          }, 0)
        },
        okText: t('layout.userMenu.agentTokens.revoke'),
        cancelText: t('layout.userMenu.agentTokens.cancel'),
        okType: 'danger',
        onOk: () => {
          onRevoke(tokenId)
        },
      })
    },
    [focusContentRef, modal, onRevoke, t],
  )
}

interface AgentTokensContentProps {
  tokensError: boolean
  tokensPending: boolean
  tokensData: AgentToken[] | undefined
  onRetry: () => void
  showRevokeError: boolean
  disabledButtonClass: string | undefined
  revokePending: boolean
  revokeVariables: string | undefined
  onConfirmRevoke: (tokenId: string) => void
}

const AgentTokensContent: FC<AgentTokensContentProps> = ({
  tokensError,
  tokensPending,
  tokensData,
  onRetry,
  showRevokeError,
  disabledButtonClass,
  revokePending,
  revokeVariables,
  onConfirmRevoke,
}) => {
  const { t } = useTranslation()
  return (
    <>
      {tokensError ? (
        <Alert
          type="error"
          title={t('layout.userMenu.agentTokens.loadError')}
          action={
            <Button size="small" onClick={onRetry}>
              {t('layout.userMenu.agentTokens.retry')}
            </Button>
          }
        />
      ) : null}
      {showRevokeError ? (
        <Alert type="error" title={t('layout.userMenu.agentTokens.revokeError')} />
      ) : null}
      {tokensError ? null : (
        <List<AgentToken>
          loading={tokensPending}
          dataSource={tokensData ?? []}
          locale={{ emptyText: t('layout.userMenu.agentTokens.empty') }}
          renderItem={(token) => (
            <TokenRow
              disabledButtonClass={disabledButtonClass}
              loading={revokeVariables === token.id && revokePending}
              onConfirmRevoke={onConfirmRevoke}
              pending={revokePending}
              token={token}
            />
          )}
        />
      )}
    </>
  )
}

export const AgentTokensDialog: FC<AgentTokensDialogProps> = ({ onClose }) => {
  const { t } = useTranslation()
  const focusContentRef = useRef<HTMLDivElement | null>(null)
  const focusContent = useCallback((element: HTMLDivElement | null) => {
    focusContentRef.current = element
    element?.focus()
  }, [])
  const disabledButtonClass = useDisabledButtonClass()
  const queryClient = useQueryClient()
  const [modal, contextHolder] = Modal.useModal()
  const tokens = useQuery({ queryKey: AGENT_TOKENS_QUERY_KEY, queryFn: listAgentTokens })
  const revoke = useMutation({
    mutationFn: revokeAgentToken,
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: AGENT_TOKENS_QUERY_KEY })
      window.setTimeout(() => {
        if (document.activeElement === document.body) focusContentRef.current?.focus()
      }, 0)
    },
  })
  const handleConfirmRevoke = useRevokeConfirmation(modal, focusContentRef, revoke.mutate)
  const showRevokeError =
    revoke.isError && !(revoke.error instanceof ApiError && revoke.error.status === 404)

  return (
    <>
      {contextHolder}
      <Modal open title={t('layout.userMenu.agentTokens.title')} onCancel={onClose} footer={null}>
        <div ref={focusContent} tabIndex={-1}>
          <AgentTokensContent
            disabledButtonClass={disabledButtonClass}
            onConfirmRevoke={handleConfirmRevoke}
            onRetry={() => {
              void tokens.refetch()
            }}
            revokePending={revoke.isPending}
            revokeVariables={revoke.variables}
            showRevokeError={showRevokeError}
            tokensData={tokens.data}
            tokensError={tokens.isError}
            tokensPending={tokens.isPending}
          />
        </div>
      </Modal>
    </>
  )
}
