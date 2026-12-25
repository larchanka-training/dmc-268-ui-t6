/** Text of the visible `<label for>` bound to this control, or null when it is not bound. */
export function boundLabelText(control: HTMLElement): string | null {
  const labelable = control as HTMLElement & { labels?: NodeListOf<HTMLLabelElement> | null }
  const label = labelable.labels?.[0]
  if (label?.htmlFor !== control.id) return null
  return label.textContent
}
