import { App, Button, Flex, Typography } from 'antd'
import { useState, type FC } from 'react'

import { useTranslation } from '../../../shared/i18n'
import type { VcsProvider } from '../../../shared/model/provider'
import { CodeBlock } from '../../../shared/ui'
import { buildBadgeSnippet, getBadgePath } from '../lib/badgeSnippet'
import styles from './RepositoryBadgeSection.module.css'

const { Text } = Typography

export interface RepositoryBadgeSectionProps {
  provider: VcsProvider
  fullName: string
}

interface BadgePreviewProps {
  previewPath: string
  previewError: boolean
  alt: string
  unavailableText: string
  onError: () => void
}

const BadgePreview: FC<BadgePreviewProps> = ({
  previewPath,
  previewError,
  alt,
  unavailableText,
  onError,
}) => (
  <div className={styles.previewContainer}>
    {previewError ? (
      <Text type="secondary">{unavailableText}</Text>
    ) : (
      <img
        alt={alt}
        className={styles.previewImage}
        key={previewPath}
        onError={onError}
        src={previewPath}
      />
    )}
  </div>
)

interface SnippetRowProps {
  snippet: string
  snippetLabel: string
  copyLabel: string
  onCopy: () => void
}

const SnippetRow: FC<SnippetRowProps> = ({ snippet, snippetLabel, copyLabel, onCopy }) => (
  <Flex align="center" className={styles.snippetRow} gap={8}>
    <CodeBlock aria-label={snippetLabel} className={styles.snippetBox} role="region" variant="box">
      {snippet}
    </CodeBlock>
    <Button onClick={onCopy}>{copyLabel}</Button>
  </Flex>
)

export const RepositoryBadgeSection: FC<RepositoryBadgeSectionProps> = ({ provider, fullName }) => {
  const { t } = useTranslation()
  const { message } = App.useApp()
  const [failedPreviewPath, setFailedPreviewPath] = useState<string | null>(null)

  if (provider !== 'github') {
    return null
  }

  const origin = window.location.origin
  const previewPath = getBadgePath(fullName)
  const previewError = failedPreviewPath === previewPath
  const snippet = buildBadgeSnippet(fullName, origin)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet)
      void message.success(t('settings.badge.copied'))
    } catch {
      void message.error(t('settings.badge.copyFailed'))
    }
  }

  return (
    <section aria-label={t('settings.badge.title')} className={styles.root}>
      <Text strong>{t('settings.badge.title')}</Text>
      <BadgePreview
        alt={t('settings.badge.previewAlt')}
        onError={() => {
          setFailedPreviewPath(previewPath)
        }}
        previewError={previewError}
        previewPath={previewPath}
        unavailableText={t('settings.badge.previewUnavailable')}
      />
      <Text type="secondary">{t('settings.badge.publicOnlyNotice')}</Text>
      <SnippetRow
        copyLabel={t('settings.badge.copy')}
        onCopy={() => {
          void handleCopy()
        }}
        snippet={snippet}
        snippetLabel={t('settings.badge.snippetLabel')}
      />
    </section>
  )
}
