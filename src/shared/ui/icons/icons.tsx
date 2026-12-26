import type { JSX, SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

/**
 * Thin stroke icons that Ant Design's set does not have in this weight: navigation and the
 * sidebar toggle. Everything else comes from `@ant-design/icons`.
 */
function Icon(props: IconProps): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      height="1em"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      viewBox="0 0 24 24"
      width="1em"
      {...props}
    />
  )
}

export function IconRepositories(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M6 19.5V5a2 2 0 0 1 2-2h10v14H8a2 2 0 0 0-2 2.5 2 2 0 0 0 2 1.5h10M10 7.5h4" />
    </Icon>
  )
}

export function IconRuns(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M10.2 8.6v6.8l5.4-3.4Z" />
    </Icon>
  )
}

export function IconAudit(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M8 3.5h6.5L19 8v11.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 7 19.5v-14A2 2 0 0 1 9 3.5Z" />
      <path d="M14 3.5V8h5M9.5 12.5h5M9.5 16h3.5" />
    </Icon>
  )
}

export function IconAnalytics(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M4 19.5h16" />
      <path d="M7.5 19.5V13M12 19.5V8.5M16.5 19.5v-7" />
    </Icon>
  )
}

export function IconPlayground(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M9 3.5h6M10 3.5v5.2l-5.2 9.3a1.8 1.8 0 0 0 1.6 2.5h11.2a1.8 1.8 0 0 0 1.6-2.5L14 8.7V3.5" />
      <path d="M7.5 14h9" />
    </Icon>
  )
}

export function IconReview(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <rect height="16" rx="3" width="18" x="3" y="4" />
      <path d="m8 10 2.5 2L8 14M13 14h3" />
    </Icon>
  )
}

export function IconSidebar(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <rect height="16" rx="3" width="18" x="3" y="4" />
      <path d="M9 4v16" />
    </Icon>
  )
}

export function IconSettings(props: IconProps): JSX.Element {
  return (
    <Icon {...props}>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </Icon>
  )
}
