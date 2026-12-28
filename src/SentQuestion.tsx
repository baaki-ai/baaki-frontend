import type { User } from 'firebase/auth'
import { useEffect, useRef, useState } from 'react'
import { Conflict, NotFound, recordSent } from './api'
import { formatDate } from './format'
import type { OpenedMessage } from './openedMessage'

type SentQuestionProps = {
  user: User
  message: OpenedMessage
  /** Gets a sentence about what was saved. */
  onAnswered: (result: string) => void
  onNotYet: () => void
}

/** Baaki can't see what happens in WhatsApp or email, so it asks. */
export default function SentQuestion({ user, message, onAnswered, onNotYet }: SentQuestionProps) {
  const { requestKey, invoiceId, clientName, copied, tone, body } = message
  const dialog = useRef<HTMLDialogElement>(null)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => dialog.current?.showModal(), [])

  async function save() {
    setFailed(false)
    setSaving(true)
    try {
      const { invoice } = await recordSent(user, requestKey, invoiceId, { tone, body })
      onAnswered(`Reminder saved. If ${clientName} hasn't paid by ${formatDate(invoice.nextCheckOn)}, it comes back to Today.`)
    } catch (e) {
      if (e instanceof Conflict) return onAnswered('This invoice is already marked as paid, so the reminder was not saved.')
      if (e instanceof NotFound) return onAnswered('This invoice was deleted, so the reminder was not saved.')
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="sent-question" onClose={onNotYet}>
      <h2 id="sent-question">Did you send this to {clientName}?</h2>
      <p className="message">{body}</p>
      {copied && <p>The message is copied. Paste it wherever you talk to them.</p>}
      {failed && <p className="error" role="alert">We couldn't save this. Check your connection and try again.</p>}
      <div className="actions">
        <button type="button" className="button primary" disabled={saving} onClick={save}>
          {saving ? 'Saving…' : 'Yes, I sent it'}
        </button>
        <button type="button" className="button secondary" disabled={saving} onClick={() => dialog.current?.close()}>
          Not yet
        </button>
      </div>
    </dialog>
  )
}
