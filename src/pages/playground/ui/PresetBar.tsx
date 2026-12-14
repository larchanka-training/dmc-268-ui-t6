import { Alert, Button } from 'antd'
import type { JSX } from 'react'

import { useTranslation } from '../../../shared/i18n'
import { PLAYGROUND_PRESETS, type PlaygroundPreset } from '../model/presets'
import styles from './PresetBar.module.css'

interface PresetBarProps {
  busy: boolean
  needsRepository: boolean
  onSelect: (preset: PlaygroundPreset) => void
}

/** One-click playground examples above the editors (ui#240). */
export function PresetBar({ busy, needsRepository, onSelect }: PresetBarProps): JSX.Element {
  const { t } = useTranslation()

  return (
    <div className={styles.section}>
      <span aria-hidden className={styles.label}>
        {t('playground.presetsLabel')}
      </span>
      <div aria-label={t('playground.presetsLabel')} className={styles.list} role="group">
        {PLAYGROUND_PRESETS.map((preset) => (
          <Button
            disabled={busy}
            key={preset.id}
            size="small"
            onClick={() => {
              onSelect(preset)
            }}
          >
            {t(preset.titleKey)}
          </Button>
        ))}
      </div>
      {needsRepository ? (
        <Alert showIcon title={t('playground.repositoryRequired')} type="info" />
      ) : null}
    </div>
  )
}
