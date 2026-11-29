import type { FC } from 'react'

import { NotFoundContent } from '../../widgets/not-found'

/**
 * What an unknown address shows inside the app shell, in place of a silent redirect: the address
 * stays in the browser, and the actions let the user go to repositories or switch workspaces.
 */
export const NotFoundPage: FC = () => <NotFoundContent />
