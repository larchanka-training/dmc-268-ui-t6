import { Button, Flex, Result, Typography } from 'antd'
import type { FC, MouseEvent } from 'react'
import { useHref, useLinkClickHandler } from 'react-router'

import type { Workspace } from '../../entities/user'
import { useAuthStore } from '../../features/auth'
import { useCurrentWorkspace } from '../../features/workspace'
import { useTranslation } from '../../shared/i18n'
import styles from './NotFoundPage.module.css'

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
 * What an unknown address shows inside the app shell, in place of a silent redirect: the address
 * stays in the browser, and the button is a real link to the repositories (it opens in a new tab
 * and navigates without a page load). When active workspaces exist, offers switching to any of them.
 */
export const NotFoundPage: FC = () => {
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
              select(id)
              handleClick(event)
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
