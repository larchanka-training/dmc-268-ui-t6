/** Home and section links that still work when the visitor is on a /legal page. */
export function homeHref(pathname: string): string {
  return normalizePath(pathname) === '/' ? '#top' : '/'
}

export function sectionHref(pathname: string, id: string): string {
  return normalizePath(pathname) === '/' ? `#${id}` : `/#${id}`
}

function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/'
}
