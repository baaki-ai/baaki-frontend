import type { SentMessage } from './types'

/** A message the user opened or copied, until they say whether they sent it. */
export type OpenedMessage = SentMessage & {
  requestKey: string
  invoiceId: string
  clientName: string
  copied: boolean
}

const storageKey = 'openedMessage'

/** Kept in the browser, because a phone may close Baaki while the user is in WhatsApp. */
export function rememberOpened(userId: string, message: OpenedMessage) {
  localStorage.setItem(storageKey, JSON.stringify({ userId, message }))
}

export function readOpened(userId: string): OpenedMessage | undefined {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
  return saved?.userId === userId ? saved.message : undefined
}

export function forgetOpened() {
  localStorage.removeItem(storageKey)
}
