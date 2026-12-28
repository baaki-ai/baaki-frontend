import { useEffect, useRef, useState } from 'react'

type SentQuestionProps = {
  copied: boolean
  /** Rejects when it couldn't be saved. */
  onSent: () => Promise<void>
  onClose: () => void
}

/** Baaki can't see what happens in WhatsApp or email, so it asks. */
export default function SentQuestion({ copied, onSent, onClose }: SentQuestionProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => dialog.current?.showModal(), [])

  async function save() {
    setFailed(false)
    setSaving(true)
    try {
      await onSent()
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="sent-question" onClose={onClose}>
      <h2 id="sent-question">Did you send it?</h2>
      {copied && <p>The message is copied. Paste it wherever you talk to your client.</p>}
      <p>If you did, Baaki saves it and tells you when to check again.</p>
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
