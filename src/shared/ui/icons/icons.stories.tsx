import type { Meta, StoryObj } from '@storybook/react-vite'

import {
  IconAnalytics,
  IconAudit,
  IconRepositories,
  IconReview,
  IconRuns,
  IconSettings,
  IconSidebar,
} from './icons'

const meta: Meta = { title: 'Свои компоненты/Icons' }

export default meta

const cell = { display: 'grid', gap: 8, justifyItems: 'center', fontSize: 12 } as const
const icon = { display: 'inline-flex', fontSize: 16 } as const

/** Thin 16 px icons for navigation. Everything else comes from `@ant-design/icons`. */
export const Navigation: StoryObj = {
  render: () => (
    <div style={{ display: 'flex', gap: 32, color: 'var(--rv-text-2)' }}>
      <span style={cell}>
        <span style={icon}>
          <IconRepositories />
        </span>
        IconRepositories
      </span>
      <span style={cell}>
        <span style={icon}>
          <IconRuns />
        </span>
        IconRuns
      </span>
      <span style={cell}>
        <span style={icon}>
          <IconAudit />
        </span>
        IconAudit
      </span>
      <span style={cell}>
        <span style={icon}>
          <IconAnalytics />
        </span>
        IconAnalytics
      </span>
      <span style={cell}>
        <span style={icon}>
          <IconReview />
        </span>
        IconReview
      </span>
      <span style={cell}>
        <span style={icon}>
          <IconSidebar />
        </span>
        IconSidebar
      </span>
      <span style={cell}>
        <span style={icon}>
          <IconSettings />
        </span>
        IconSettings
      </span>
    </div>
  ),
}
