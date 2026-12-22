/** In a low window, what appears under the last buttons would otherwise go unseen. */
export function bringIntoView(element: HTMLElement | null) {
  element?.scrollIntoView({ block: 'nearest' })
}
