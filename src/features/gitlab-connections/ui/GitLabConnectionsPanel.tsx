import { Alert, App, Button, Flex, Input, Select, Typography } from 'antd'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import {
  useRef,
  useState,
  type Dispatch,
  type FC,
  type ReactNode,
  type SetStateAction,
} from 'react'

import { REPOSITORIES_QUERY_KEY } from '../../../entities/repository'
import type { Workspace } from '../../../entities/user'
import { useTranslation } from '../../../shared/i18n'
import { safeHttpUrl } from '../../../shared/lib/safeHttpUrl'
import {
  GITLAB_CONNECTIONS_QUERY_KEY,
  connectGitLabProject,
  discoverGitLabProjects,
  disconnectGitLabProject,
  useGitLabConnections,
} from '../api'
import { gitlabErrorMessage } from '../lib/gitlabErrorMessage'
import {
  GitLabTokenSchema,
  type GitLabConnectionItem,
  type GitLabDiscoveredProject,
} from '../model/schemas'
import styles from './GitLabConnectionsPanel.module.css'

const { Text, Title } = Typography

export interface GitLabConnectionsPanelProps {
  workspaces: Workspace[]
}

interface ManualWebhook {
  projectName: string
  url: string
  secret: string
}

interface AutomaticNotice {
  projectName: string
  status: GitLabConnectionItem['status']
}

interface GitLabPanelSession {
  t: (key: string, options?: Record<string, string>) => string
  message: ReturnType<typeof App.useApp>['message']
  modal: ReturnType<typeof App.useApp>['modal']
  queryClient: QueryClient
  workspaceId: string | null
  setWorkspaceId: Dispatch<SetStateAction<string | null>>
  token: string
  setToken: Dispatch<SetStateAction<string>>
  projects: GitLabDiscoveredProject[]
  setProjects: Dispatch<SetStateAction<GitLabDiscoveredProject[]>>
  manualWebhook: ManualWebhook | null
  setManualWebhook: Dispatch<SetStateAction<ManualWebhook | null>>
  automaticNotice: AutomaticNotice | null
  setAutomaticNotice: Dispatch<SetStateAction<AutomaticNotice | null>>
  busy: boolean
  setBusy: Dispatch<SetStateAction<boolean>>
  formError: string | null
  setFormError: Dispatch<SetStateAction<string | null>>
  workspaceEpoch: ReturnType<typeof useRef<number>>
  connections: ReturnType<typeof useGitLabConnections>
}

interface GitLabPanelController extends GitLabPanelSession {
  statusText: (status: GitLabConnectionItem['status']) => string
  resetWorkspace: (id: string) => void
  discover: () => void
  connect: (project: GitLabDiscoveredProject) => void
  copyValue: (value: string) => void
  confirmDisconnect: (connection: GitLabConnectionItem) => void
}

function useGitLabPanelSession(): GitLabPanelSession {
  const { t } = useTranslation()
  const { message, modal } = App.useApp()
  const queryClient = useQueryClient()
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [token, setToken] = useState('')
  const [projects, setProjects] = useState<GitLabDiscoveredProject[]>([])
  const [manualWebhook, setManualWebhook] = useState<ManualWebhook | null>(null)
  const [automaticNotice, setAutomaticNotice] = useState<AutomaticNotice | null>(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const workspaceEpoch = useRef(0)
  const connections = useGitLabConnections(workspaceId)

  const translate = (key: string, options?: Record<string, string>): string => {
    const lookup = t as (phrase: string, values?: Record<string, string>) => string
    return options === undefined ? lookup(key) : lookup(key, options)
  }

  return {
    t: translate,
    message,
    modal,
    queryClient,
    workspaceId,
    setWorkspaceId,
    token,
    setToken,
    projects,
    setProjects,
    manualWebhook,
    setManualWebhook,
    automaticNotice,
    setAutomaticNotice,
    busy,
    setBusy,
    formError,
    setFormError,
    workspaceEpoch,
    connections,
  }
}

async function refreshGitLabLists(
  queryClient: QueryClient,
  affectedWorkspaceId: string,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: [...GITLAB_CONNECTIONS_QUERY_KEY, affectedWorkspaceId],
    }),
    queryClient.invalidateQueries({ queryKey: REPOSITORIES_QUERY_KEY }),
  ])
}

function parsedGitLabToken(session: GitLabPanelSession): string | null {
  const value = session.token.trim()
  if (!value) {
    session.setFormError(session.t('gitlab.panel.tokenRequired'))
    return null
  }
  if (!GitLabTokenSchema.safeParse(value).success) {
    session.setFormError(session.t('gitlab.panel.invalidToken'))
    return null
  }
  return value
}

function resetGitLabWorkspace(session: GitLabPanelSession, id: string): void {
  session.workspaceEpoch.current = (session.workspaceEpoch.current ?? 0) + 1
  session.setWorkspaceId(id)
  session.setToken('')
  session.setProjects([])
  session.setManualWebhook(null)
  session.setAutomaticNotice(null)
  session.setBusy(false)
  session.setFormError(null)
}

async function discoverGitLabProjectsForPanel(session: GitLabPanelSession): Promise<void> {
  if (!session.workspaceId) return
  const value = parsedGitLabToken(session)
  if (!value) return
  const affectedWorkspaceId = session.workspaceId
  const epoch = session.workspaceEpoch.current
  session.setBusy(true)
  session.setFormError(null)
  try {
    const result = await discoverGitLabProjects(affectedWorkspaceId, { token: value })
    if (epoch !== session.workspaceEpoch.current) return
    session.setProjects(result.projects)
  } catch (error) {
    if (epoch === session.workspaceEpoch.current) session.setFormError(gitlabErrorMessage(error))
  } finally {
    if (epoch === session.workspaceEpoch.current) session.setBusy(false)
  }
}

async function connectDiscoveredGitLabProject(
  session: GitLabPanelSession,
  project: GitLabDiscoveredProject,
): Promise<void> {
  if (!session.workspaceId) return
  const value = parsedGitLabToken(session)
  if (!value) return
  const affectedWorkspaceId = session.workspaceId
  const epoch = session.workspaceEpoch.current
  session.setBusy(true)
  session.setFormError(null)
  try {
    const result = await connectGitLabProject(affectedWorkspaceId, {
      token: value,
      projectId: project.projectId,
    })
    await refreshGitLabLists(session.queryClient, affectedWorkspaceId)
    if (epoch !== session.workspaceEpoch.current) return
    if (result.webhook) {
      session.setManualWebhook({
        projectName: result.pathWithNamespace,
        url: result.webhook.url,
        secret: result.webhook.secret,
      })
      session.setAutomaticNotice(null)
    } else {
      session.setManualWebhook(null)
      session.setAutomaticNotice({
        projectName: result.pathWithNamespace,
        status: result.status,
      })
    }
    session.setToken('')
    session.setProjects([])
    void session.message.success(session.t('gitlab.panel.connected'))
  } catch (error) {
    if (epoch === session.workspaceEpoch.current) session.setFormError(gitlabErrorMessage(error))
  } finally {
    if (epoch === session.workspaceEpoch.current) session.setBusy(false)
  }
}

async function copyGitLabSetupValue(session: GitLabPanelSession, value: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value)
    void session.message.success(session.t('gitlab.panel.copied'))
  } catch {
    void session.message.error(session.t('gitlab.panel.copyFailed'))
  }
}

async function disconnectGitLabConnection(
  session: GitLabPanelSession,
  installationId: string,
): Promise<void> {
  if (!session.workspaceId) return
  const affectedWorkspaceId = session.workspaceId
  const epoch = session.workspaceEpoch.current
  session.setBusy(true)
  session.setFormError(null)
  try {
    await disconnectGitLabProject(affectedWorkspaceId, installationId)
    await refreshGitLabLists(session.queryClient, affectedWorkspaceId)
    if (epoch !== session.workspaceEpoch.current) return
    session.setManualWebhook(null)
    session.setAutomaticNotice(null)
    void session.message.success(session.t('gitlab.panel.disconnected'))
  } catch (error) {
    if (epoch === session.workspaceEpoch.current) session.setFormError(gitlabErrorMessage(error))
  } finally {
    if (epoch === session.workspaceEpoch.current) session.setBusy(false)
  }
}

function confirmGitLabDisconnect(
  session: GitLabPanelSession,
  workspaces: Workspace[],
  connection: GitLabConnectionItem,
): void {
  if (!session.workspaceId) return
  const workspaceId = session.workspaceId
  const workspaceName = workspaces.find((workspace) => workspace.id === workspaceId)?.name
  session.modal.confirm({
    title: session.t('gitlab.panel.confirmDisconnectTitle'),
    content: session.t('gitlab.panel.confirmDisconnectContent', {
      workspace: workspaceName ?? workspaceId,
      project: connection.pathWithNamespace,
    }),
    okText: session.t('gitlab.panel.disconnect'),
    okButtonProps: { danger: true },
    cancelText: session.t('gitlab.panel.cancel'),
    onOk: () => disconnectGitLabConnection(session, connection.id),
  })
}

function useGitLabConnectionsPanel(workspaces: Workspace[]): GitLabPanelController {
  const session = useGitLabPanelSession()
  const statusText = (status: GitLabConnectionItem['status']) =>
    status === 'active'
      ? session.t('gitlab.panel.webhookActive')
      : session.t('gitlab.panel.webhookPending')

  return {
    ...session,
    statusText,
    resetWorkspace: (id) => {
      resetGitLabWorkspace(session, id)
    },
    discover: () => {
      void discoverGitLabProjectsForPanel(session)
    },
    connect: (project) => {
      void connectDiscoveredGitLabProject(session, project)
    },
    copyValue: (value) => {
      void copyGitLabSetupValue(session, value)
    },
    confirmDisconnect: (connection) => {
      confirmGitLabDisconnect(session, workspaces, connection)
    },
  }
}

function connectionRows(panel: GitLabPanelController): ReactNode {
  return panel.connections.data?.connections.map((connection) => (
    <Flex align="center" gap="small" key={connection.id} wrap>
      <Text>{connection.pathWithNamespace}</Text>
      <Text type="secondary">{panel.statusText(connection.status)}</Text>
      <Button
        danger
        disabled={panel.busy}
        onClick={() => {
          panel.confirmDisconnect(connection)
        }}
      >
        {panel.t('gitlab.panel.disconnectProject', { project: connection.pathWithNamespace })}
      </Button>
    </Flex>
  ))
}

function discoveredProjectRows(panel: GitLabPanelController): ReactNode {
  return panel.projects.map((project) => (
    <Flex align="center" gap="small" key={project.projectId} wrap>
      {safeHttpUrl(project.webUrl) ? (
        <a href={project.webUrl} rel="noreferrer" target="_blank">
          {project.pathWithNamespace}
        </a>
      ) : (
        <Text>{project.pathWithNamespace}</Text>
      )}
      <Button
        disabled={panel.busy || !panel.token.trim()}
        onClick={() => {
          panel.connect(project)
        }}
      >
        {panel.t('gitlab.panel.connectProject', { project: project.pathWithNamespace })}
      </Button>
    </Flex>
  ))
}

function ManualWebhookAlert({
  manualWebhook,
  onCopy,
  onClose,
}: {
  manualWebhook: ManualWebhook
  onCopy: (value: string) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  return (
    <Alert
      description={
        <Flex gap="small" vertical>
          <Text>{t('gitlab.panel.saveSecret')}</Text>
          <Text>{t('gitlab.panel.manualSteps')}</Text>
          <Text strong>{t('gitlab.panel.webhookUrl')}</Text>
          <Text>{manualWebhook.url}</Text>
          <Button
            aria-label={t('gitlab.panel.copyUrlFor', { project: manualWebhook.projectName })}
            onClick={() => {
              onCopy(manualWebhook.url)
            }}
          >
            {t('gitlab.panel.copyUrl')}
          </Button>
          <Text strong>{t('gitlab.panel.webhookSecret')}</Text>
          <Text>{manualWebhook.secret}</Text>
          <Button
            aria-label={t('gitlab.panel.copySecretFor', { project: manualWebhook.projectName })}
            onClick={() => {
              onCopy(manualWebhook.secret)
            }}
          >
            {t('gitlab.panel.copySecret')}
          </Button>
          <Button
            aria-label={t('gitlab.panel.closeSetupFor', { project: manualWebhook.projectName })}
            onClick={onClose}
          >
            {t('gitlab.panel.close')}
          </Button>
        </Flex>
      }
      title={t('gitlab.panel.setupWebhookFor', { project: manualWebhook.projectName })}
      type="info"
    />
  )
}

function AutomaticWebhookNotice({ panel }: { panel: GitLabPanelController }) {
  const { t } = useTranslation()
  if (!panel.automaticNotice) return null
  return (
    <Alert
      description={t('gitlab.panel.automaticWebhook', {
        status: panel.statusText(panel.automaticNotice.status),
      })}
      title={panel.automaticNotice.projectName}
      type="success"
    />
  )
}

function TokenField({ token, onChange }: { token: string; onChange: (value: string) => void }) {
  const { t } = useTranslation()
  return (
    <div className={styles.field}>
      <label htmlFor="gitlab-access-token">{t('gitlab.panel.token')}</label>
      <Input.Password
        aria-describedby="gitlab-token-hint"
        aria-label={t('gitlab.panel.token')}
        autoComplete="new-password"
        className={styles.tokenField}
        id="gitlab-access-token"
        onChange={(event) => {
          onChange(event.target.value)
        }}
        value={token}
      />
      <Text id="gitlab-token-hint" type="secondary">
        {t('gitlab.panel.tokenHint')}
      </Text>
    </div>
  )
}

function WorkspaceField({
  workspaces,
  workspaceId,
  onChange,
}: {
  workspaces: Workspace[]
  workspaceId: string | null
  onChange: (id: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div className={styles.field}>
      <span aria-hidden="true">{t('gitlab.panel.portalWorkspace')}</span>
      <Select
        aria-label={t('gitlab.panel.portalWorkspace')}
        className={styles.workspaceSelect}
        disabled={workspaces.length === 0}
        onChange={onChange}
        options={workspaces.map((workspace) => ({ label: workspace.name, value: workspace.id }))}
        placeholder={t('gitlab.panel.workspacePlaceholder')}
        value={workspaceId}
      />
    </div>
  )
}

function WorkspacePrompt({ workspaces }: { workspaces: Workspace[] }) {
  const { t } = useTranslation()
  if (workspaces.length === 0) {
    return (
      <Alert
        description={t('gitlab.panel.noWorkspacesDescription')}
        title={t('gitlab.panel.noWorkspacesTitle')}
        type="info"
      />
    )
  }
  return <Text type="secondary">{t('gitlab.panel.chooseWorkspace')}</Text>
}

function GitLabWorkspaceBody({ panel }: { panel: GitLabPanelController }) {
  const { t } = useTranslation()
  return (
    <Flex gap="middle" vertical>
      {panel.connections.isError ? (
        <Alert description={gitlabErrorMessage(panel.connections.error)} showIcon type="error" />
      ) : null}
      {panel.formError ? <Alert description={panel.formError} showIcon type="error" /> : null}
      {connectionRows(panel)}
      <AutomaticWebhookNotice panel={panel} />
      {panel.manualWebhook ? (
        <ManualWebhookAlert
          manualWebhook={panel.manualWebhook}
          onClose={() => {
            panel.setManualWebhook(null)
          }}
          onCopy={panel.copyValue}
        />
      ) : null}
      <TokenField onChange={panel.setToken} token={panel.token} />
      <Button
        disabled={!panel.token.trim() || panel.busy}
        onClick={() => {
          panel.discover()
        }}
      >
        {t('gitlab.panel.findProjects')}
      </Button>
      {discoveredProjectRows(panel)}
    </Flex>
  )
}

export const GitLabConnectionsPanel: FC<GitLabConnectionsPanelProps> = ({ workspaces }) => {
  const { t } = useTranslation()
  const panel = useGitLabConnectionsPanel(workspaces)

  return (
    <section aria-label={t('gitlab.panel.ariaLabel')} className={styles.panel}>
      <Title level={3}>{t('gitlab.panel.title')}</Title>
      <Text>{t('gitlab.panel.intro')}</Text>
      <WorkspaceField
        onChange={panel.resetWorkspace}
        workspaceId={panel.workspaceId}
        workspaces={workspaces}
      />
      {panel.workspaceId === null ? (
        <WorkspacePrompt workspaces={workspaces} />
      ) : (
        <GitLabWorkspaceBody panel={panel} />
      )}
    </section>
  )
}
