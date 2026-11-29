import { Button, Flex, Result, Typography } from 'antd'
import type { FC, MouseEvent } from 'react'
import { useHref, useLinkClickHandler } from 'react-router'

import type { Workspace } from '../../../entities/user'
import { useAuthStore } from '../../../features/auth'
import { useCurrentWorkspace } from '../../../features/workspace'
import { useTranslation } from '../../../shared/i18n'
import styles from './NotFoundContent.module.css'

const REPOSITORIES = '/repositories'

const AvailableWorkspaces: FC<{
  href: string
  workspaces: Workspace[]
  onSelect: (id: string, event: MouseEvent<HTMLElement>) => void
}> = ({ href, workspaces, onSelect }) => {
  const { t } = useTranslation()
  if (workspaces.length === 0) {
    return null
  }
  return (
    <Flex align="center" gap="small" vertical>
      <Typography.Text type="secondary">{t('layout.notFound.availableWorkspaces')}</Typography.Text>
      <Flex gap="small" justify="center" wrap>
        {workspaces.map((workspace) => (
          <Button
            href={href}
            key={workspace.id}
            onClick={(event) => {
              onSelect(workspace.id, event)
            }}
          >
            {workspace.name}
          </Button>
        ))}
      </Flex>
    </Flex>
  )
}

/**
 * Shared 404 view for unknown routes (`NotFoundPage`) and 404 resource pages (`RunDetailPage`,
 * `RepositorySettingsPage`): renders "Go to repositories" and available workspace switch links.
 */
export const NotFoundContent: FC = () => {
  const { t } = useTranslation()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const { workspaces, select } = useCurrentWorkspace(isAuthenticated)
  const href = useHref(REPOSITORIES)
  const handleClick = useLinkClickHandler<HTMLElement>(REPOSITORIES)

  return (
    <Result
      extra={
        <Flex align="center" gap="middle" vertical>
          <Button href={href} onClick={handleClick} type="primary">
            {t('layout.notFound.toRepositories')}
          </Button>
          <AvailableWorkspaces
            href={href}
            onSelect={(id, event) => {
              handleClick(event)
              // Switch the active workspace only on in-tab navigation, never on Ctrl/Cmd-click.
              if (event.defaultPrevented) {
                select(id)
              }
            }}
            workspaces={workspaces}
          />
        </Flex>
      }
      status="404"
      subTitle={t('layout.notFound.description')}
      title={<h1 className={styles.title}>{t('layout.notFound.title')}</h1>}
    />
  )
}
