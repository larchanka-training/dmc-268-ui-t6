import type { Meta, StoryObj } from '@storybook/react-vite'

import { BlockHeading } from './BlockHeading'

const meta: Meta<typeof BlockHeading> = {
  title: 'Свои компоненты/BlockHeading',
  component: BlockHeading,
  args: { level: 2, children: 'Числа по дням' },
}

export default meta
type Story = StoryObj<typeof BlockHeading>

export const Default: Story = {}

/** Focusable from code, the way the rules-status heading is. Not a Tab stop. */
export const Focusable: Story = {
  args: { children: 'Правила ревью', tabIndex: -1 },
}
