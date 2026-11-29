import { Alert, App, Button, Flex, Input, Modal, Typography } from 'antd'
import { useEffect, useRef, useState, type FC } from 'react'

import type { Workspace } from '../../../entities/user'
import { ApiError } from '../../../shared/api/client'
import { useTranslation } from '../../../shared/i18n'
import { useDisabledButtonClass } from '../../../shared/ui'
import { isWorkspaceNotFound, useDeleteWorkspace } from '../api'
import { WorkspaceNameMismatchErrorSchema } from '../model/schemas'
import styles from './DeleteWorkspaceModal.module.css'

export interface DeleteWorkspaceModalProps {
  open: boolean
  workspace: Workspace
  onClose: () => void
  onDeleted?: () => void
}

function isWorkspaceNameMismatch(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    err.status === 422 &&
    WorkspaceNameMismatchErrorSchema.safeParse(err.data).success
  )
}

function useDeletionNotify(onDeleted: (() => void) | undefined) {
  const wasDeletedRef = useRef(false)
  const notifyDeleted = () => {
    if (!wasDeletedRef.current) return
    wasDeletedRef.current = false
    onDeleted?.()
  }
  // After the last workspace is deleted the page drops the danger zone before `afterClose` runs.
  const notifyDeletedRef = useRef(notifyDeleted)
  useEffect(() => {
    notifyDeletedRef.current = notifyDeleted
  })
  useEffect(
    () => () => {
      notifyDeletedRef.current()
    },
    [],
  )
  return { wasDeletedRef, notifyDeleted }
}

const DeleteWarningsAlert: FC = () => {
  const { t } = useTranslation()
  return (
    <Alert
      description={
        <ul className={styles.warningList}>
          <li>{t('settings.workspace.dangerZone.warningStripe')}</li>
          <li>{t('settings.workspace.dangerZone.warningBalance')}</li>
          <li>{t('settings.workspace.dangerZone.warningData')}</li>
        </ul>
      }
      showIcon
      title={t('settings.workspace.dangerZone.warningsTitle')}
      type="error"
    />
  )
}

interface DeleteModalFooterProps {
  isPending: boolean
  isMatch: boolean
  confirmBlocked: boolean
  onCancel: () => void
  onConfirm: () => void
}

const DeleteModalFooter: FC<DeleteModalFooterProps> = ({
  isPending,
  isMatch,
  confirmBlocked,
  onCancel,
  onConfirm,
}) => {
  const { t } = useTranslation()
  const disabledButtonClass = useDisabledButtonClass()
  return (
    <div className={styles.modalFooter}>
      <Button
        aria-disabled={isPending ? true : undefined}
        className={isPending ? disabledButtonClass : undefined}
        onClick={isPending ? undefined : onCancel}
      >
        {t('settings.workspace.dangerZone.cancelButton')}
      </Button>
      <Button
        danger
        aria-disabled={confirmBlocked ? true : undefined}
        className={isPending ? disabledButtonClass : undefined}
        disabled={!isMatch}
        loading={isPending}
        onClick={confirmBlocked ? undefined : onConfirm}
        type="primary"
      >
        {t('settings.workspace.dangerZone.confirmButton')}
      </Button>
    </div>
  )
}

function deleteErrorKey(err: unknown) {
  return isWorkspaceNameMismatch(err)
    ? 'settings.workspace.dangerZone.nameMismatch'
    : 'settings.workspace.dangerZone.deleteFailed'
}

function useDeleteWorkspaceDialog(
  workspace: Workspace,
  onClose: () => void,
  onSuccess: () => void,
) {
  const { t } = useTranslation()
  const { message } = App.useApp()
  const [confirmationInput, setConfirmationInput] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const { isPending, mutateAsync } = useDeleteWorkspace()
  const isMatch = confirmationInput === workspace.name
  const confirmBlocked = !isMatch || isPending

  const handleClose = () => {
    setConfirmationInput('')
    setErrorMessage(null)
    onClose()
  }

  const handleInputChange = (value: string) => {
    setConfirmationInput(value)
    if (errorMessage) setErrorMessage(null)
  }

  const handleConfirm = async () => {
    if (confirmBlocked) return
    setErrorMessage(null)
    try {
      await mutateAsync({ workspaceId: workspace.id, confirmationName: confirmationInput })
    } catch (err) {
      if (!isWorkspaceNotFound(err)) {
        setErrorMessage(t(deleteErrorKey(err)))
        return
      }
    }
    message.success(t('settings.workspace.dangerZone.successNotification'))
    onSuccess()
    handleClose()
  }

  return {
    confirmationInput,
    errorMessage,
    isPending,
    isMatch,
    confirmBlocked,
    handleClose,
    handleInputChange,
    handleConfirm,
  }
}

const DeleteConfirmationField: FC<{
  workspaceName: string
  value: string
  readOnly: boolean
  onChange: (value: string) => void
}> = ({ workspaceName, value, readOnly, onChange }) => {
  const { t } = useTranslation()
  return (
    <div>
      <Typography.Paragraph>
        {t('settings.workspace.dangerZone.confirmPrompt', { name: workspaceName })}
      </Typography.Paragraph>
      <Input
        aria-label={t('settings.workspace.dangerZone.confirmInputLabel')}
        autoFocus
        onChange={(e) => {
          onChange(e.target.value)
        }}
        placeholder={workspaceName}
        readOnly={readOnly}
        value={value}
      />
    </div>
  )
}

export const DeleteWorkspaceModal: FC<DeleteWorkspaceModalProps> = ({
  open,
  workspace,
  onClose,
  onDeleted,
}) => {
  const { t } = useTranslation()
  const { wasDeletedRef, notifyDeleted } = useDeletionNotify(onDeleted)
  const dialog = useDeleteWorkspaceDialog(workspace, onClose, () => {
    wasDeletedRef.current = true
  })

  return (
    <Modal
      afterClose={notifyDeleted}
      closable={!dialog.isPending}
      destroyOnHidden
      // Custom footer layout: keeps confirmation input and action buttons grouped cleanly in document order
      // with custom aria-disabled/loading focus-preservation semantics during in-flight deletion.
      footer={null}
      keyboard={!dialog.isPending}
      mask={{ closable: !dialog.isPending }}
      onCancel={dialog.handleClose}
      open={open}
      title={t('settings.workspace.dangerZone.modalTitle')}
    >
      <Flex gap="middle" vertical>
        <DeleteWarningsAlert />
        {dialog.errorMessage ? <Alert showIcon title={dialog.errorMessage} type="error" /> : null}
        <DeleteConfirmationField
          onChange={dialog.handleInputChange}
          readOnly={dialog.isPending}
          value={dialog.confirmationInput}
          workspaceName={workspace.name}
        />
        <DeleteModalFooter
          confirmBlocked={dialog.confirmBlocked}
          isMatch={dialog.isMatch}
          isPending={dialog.isPending}
          onCancel={dialog.handleClose}
          onConfirm={() => {
            void dialog.handleConfirm()
          }}
        />
      </Flex>
    </Modal>
  )
}
