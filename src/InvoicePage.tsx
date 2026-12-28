import type { User } from 'firebase/auth'
import { useCallback, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { changeStatus, Conflict, getInvoice, NotFound } from './api'
import { describeDue, isLate } from './dueDate'
import { daysLate, formatPaise, formatTime } from './format'
import MessageBox from './MessageBox'
import type { OpenedMessage } from './openedMessage'
import type { Invoice, InvoiceDetails, InvoiceEvent } from './types'
import { useLoaded } from './useLoaded'

const eventNames: Record<InvoiceEvent['type'], string> = {
  CREATED: 'Invoice added',
  PAID: 'Marked as paid',
  REOPENED: 'Payment undone',
  REMINDER_SENT: 'Reminder sent',
  CLIENT_PROMISED: 'Client promised to pay',
  CLIENT_REPORTED_PROBLEM: 'Client reported a problem',
  CLIENT_SAYS_PAID: "Client says it's paid",
  CLIENT_REPLIED: 'Client replied',
}

type InvoicePageProps = { user: User; onMessageOpened: (message: OpenedMessage) => void }

export default function InvoicePage({ user, onMessageOpened }: InvoicePageProps) {
  const { invoiceId } = useParams()
  const load = useCallback((user: User) => getInvoice(user, invoiceId!), [invoiceId])
  const { data: details, setData: setDetails, error, tryAgain } = useLoaded(load, user)

  return (
    <main className="page">
      <Link to="/records" className="back">← Your records</Link>
      {error instanceof NotFound ? (
        <>
          <h1>We couldn't find this invoice</h1>
          <p className="soft">Check the address, or open the invoice from your records.</p>
        </>
      ) : error ? (
        <>
          <p role="alert">We couldn't load this invoice. Check your connection and try again.</p>
          <button type="button" className="button primary" onClick={tryAgain}>Try again</button>
        </>
      ) : !details ? (
        <p role="status">Loading the invoice…</p>
      ) : (
        <>
          <Summary invoice={details.invoice} />
          {details.invoice.status === 'UNPAID' && (
            <MessageBox
              user={user}
              invoice={details.invoice}
              waiting={isWaiting(details)}
              onOpened={onMessageOpened}
              onReload={tryAgain}
            />
          )}
          <StatusButtons user={user} invoice={details.invoice} onChanged={setDetails} onReload={tryAgain} />
          <h2>What's happened so far</h2>
          <ol className="history">
            {details.history.map((event) => (
              <li key={event.createdAt}>
                <strong>{eventNames[event.type]}</strong>
                <time dateTime={event.createdAt}>{formatTime(event.createdAt)}</time>
              </li>
            ))}
          </ol>
        </>
      )}
    </main>
  )
}

/** A reminder was sent, and it's too early to send another. */
function isWaiting({ invoice, history }: InvoiceDetails) {
  return history.at(-1)?.type === 'REMINDER_SENT' && daysLate(invoice.nextCheckOn) < 0
}

function Summary({ invoice }: { invoice: Invoice }) {
  return (
    <>
      <h1>{invoice.work}</h1>
      <p><Link to={`/clients/${invoice.clientId}`}>{invoice.clientName}</Link></p>
      <p className="total">{formatPaise(invoice.amountPaise)}</p>
      <p role="status" className={isLate(invoice) ? 'late' : undefined}>{describeDue(invoice)}</p>
    </>
  )
}

type StatusButtonsProps = {
  user: User
  invoice: Invoice
  onChanged: (details: InvoiceDetails) => void
  onReload: () => void
}

function StatusButtons({ user, invoice, onChanged, onReload }: StatusButtonsProps) {
  const question = useRef<HTMLDialogElement>(null)
  const [problem, setProblem] = useState<'failed' | 'changedElsewhere'>()
  const [saving, setSaving] = useState(false)

  async function save(status: Invoice['status']) {
    question.current?.close()
    setProblem(undefined)
    setSaving(true)
    try {
      onChanged(await changeStatus(user, invoice, status))
    } catch (e) {
      setProblem(e instanceof Conflict ? 'changedElsewhere' : 'failed')
    } finally {
      setSaving(false)
    }
  }

  function loadLatest() {
    setProblem(undefined)
    onReload()
  }

  if (problem === 'changedElsewhere') {
    return (
      <>
        <p className="error" role="alert">This invoice was changed somewhere else, so nothing was saved.</p>
        <div><button type="button" className="button primary" onClick={loadLatest}>Show the latest</button></div>
      </>
    )
  }

  return (
    <>
      <div>
        {invoice.status === 'PAID' ? (
          <button type="button" className="button secondary" disabled={saving} onClick={() => save('UNPAID')}>
            Undo payment
          </button>
        ) : (
          <button
            type="button"
            className="button secondary"
            disabled={saving}
            onClick={() => question.current?.showModal()}
          >
            Mark as paid
          </button>
        )}
      </div>
      {problem === 'failed' && (
        <p className="error" role="alert">We couldn't save this. Check your connection and try again.</p>
      )}
      <dialog ref={question} aria-labelledby="question">
        <h2 id="question">Have you received {formatPaise(invoice.amountPaise)}?</h2>
        <p>Baaki will treat this invoice as closed. You can undo this later.</p>
        <div className="actions">
          <button type="button" className="button primary" onClick={() => save('PAID')}>Yes, mark as paid</button>
          <button type="button" className="button secondary" onClick={() => question.current?.close()}>Not yet</button>
        </div>
      </dialog>
    </>
  )
}
