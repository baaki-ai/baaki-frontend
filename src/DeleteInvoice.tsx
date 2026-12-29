import type { User } from 'firebase/auth'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { deleteInvoice, NotFound } from './api'
import { formatPaise } from './format'
import type { Invoice } from './types'

export default function DeleteInvoice({ user, invoice }: { user: User; invoice: Invoice }) {
  const navigate = useNavigate()
  const question = useRef<HTMLDialogElement>(null)
  const [deleting, setDeleting] = useState(false)
  const [failed, setFailed] = useState(false)

  async function deleteForGood() {
    question.current?.close()
    setFailed(false)
    setDeleting(true)
    try {
      await deleteInvoice(user, invoice.invoiceId)
    } catch (e) {
      // Not found means an earlier try, or another tab, already deleted it
      if (!(e instanceof NotFound)) {
        setFailed(true)
        setDeleting(false)
        return
      }
    }
    navigate('/records', { replace: true })
  }

  return (
    <>
      <div>
        <button
          type="button"
          className="button danger"
          disabled={deleting}
          onClick={() => question.current?.showModal()}
        >
          {deleting ? 'Deleting…' : 'Delete invoice'}
        </button>
      </div>
      {failed && <p className="error" role="alert">We couldn't delete this. Check your connection and try again.</p>}
      <dialog ref={question} aria-labelledby="delete-question">
        <h2 id="delete-question">Delete this invoice?</h2>
        <p>
          {invoice.work}, {formatPaise(invoice.amountPaise)} from {invoice.clientName}. Its payments, history,
          messages and replies are deleted too. You can't undo this.
        </p>
        <div className="actions">
          <button type="button" className="button secondary" onClick={() => question.current?.close()}>Keep it</button>
          <button type="button" className="button danger" onClick={deleteForGood}>Delete for good</button>
        </div>
      </dialog>
    </>
  )
}
