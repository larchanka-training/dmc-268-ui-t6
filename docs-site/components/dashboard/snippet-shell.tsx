'use client'

/*
 * The frame of a settings snippet: the app's design system and background, tight padding, no
 * sidebar. The shots script measures it to size the picture.
 */
import type { ReactNode } from 'react'
import { MockupProviders } from './mockup-provider'

export function SnippetShell({ children }: { children: ReactNode }) {
  return (
    <MockupProviders>
      <div style={{ padding: 16, overflow: 'hidden' }}>{children}</div>
    </MockupProviders>
  )
}
