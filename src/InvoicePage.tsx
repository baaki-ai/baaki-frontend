import type { User } from 'firebase/auth'
import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getInvoice, NotFound } from './api'
import DeleteInvoice from './DeleteInvoice'
import { describeDue, isLate } from './dueDate'
import { daysLate, formatDate, formatPaise } from './format'
import EditInvoice from './EditInvoice'
import History from './History'
import MessageBox from './MessageBox'
import type { OpenedMessage } from './openedMessage'
import Payments from './Payments'
import ReplyBox from './ReplyBox'
import type { Invoice, InvoiceDetails, InvoiceEvent } from './types'
import { useLoaded } from './useLoaded'

const waitingReasons: Partial<Record<InvoiceEvent['type'], string>> = {
  REMINDER_SENT: "You've sent a reminder.",
  CLIENT_PROMISED: 'They promised to pay.',
  CLIENT_REPORTED_PROBLEM: 'They reported a problem.',
  PART_PAID: 'They paid part of it.',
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
          <Summary user={user} invoice={details.invoice} onChanged={setDetails} onReload={tryAgain} />
          {details.invoice.status === 'UNPAID' && (
            <>
              <MessageBox
                key={details.invoice.version}
                user={user}
                invoice={details.invoice}
                advice={adviceFor(details)}
                onOpened={onMessageOpened}
                onReload={tryAgain}
              />
              <ReplyBox
                user={user}
                invoiceId={details.invoice.invoiceId}
                onSaved={setDetails}
                onReload={tryAgain}
              />
            </>
          )}
          <Payments user={user} details={details} onChanged={setDetails} onReload={tryAgain} />
          <h2>What's happened so far</h2>
          <History events={details.history} />
          {isLate(details.invoice) && (
            <>
              <h2>If they never pay</h2>
              <p>
                <Link to={`/records/${details.invoice.invoiceId}/claim-pack`}>Prepare a claim pack</Link>: your records
                in one PDF, for the government's dispute portal.
              </p>
            </>
          )}
          <DeleteInvoice user={user} invoice={details.invoice} />
        </>
      )}
    </main>
  )
}

/** What to do when it isn't time for another reminder. */
function adviceFor({ invoice, history }: InvoiceDetails) {
  // A correction doesn't change what the user is waiting for
  const lastEvent = history.findLast(({ type }) => type !== 'CORRECTED')?.type
  if (lastEvent === 'CLIENT_SAYS_PAID') return "They say it's paid. If the money is in your bank, add the payment."

  const reason = lastEvent && waitingReasons[lastEvent]
  const waiting = daysLate(invoice.nextCheckOn) < 0
  return reason && waiting ? `${reason} Check again on ${formatDate(invoice.nextCheckOn)}.` : undefined
}

type SummaryProps = {
  user: User
  invoice: Invoice
  onChanged: (details: InvoiceDetails) => void
  onReload: () => void
}

function Summary({ user, invoice, onChanged, onReload }: SummaryProps) {
  const [editing, setEditing] = useState(false)
  const partPaid = invoice.status === 'UNPAID' && invoice.owedPaise < invoice.amountPaise

  function finish(details: InvoiceDetails) {
    onChanged(details)
    setEditing(false)
  }

  function loadLatest() {
    onReload()
    setEditing(false)
  }

  if (editing) {
    return (
      <EditInvoice
        user={user}
        invoice={invoice}
        onSaved={finish}
        onCancel={() => setEditing(false)}
        onReload={loadLatest}
      />
    )
  }

  return (
    <>
      <h1>{invoice.work}</h1>
      <p><Link to={`/clients/${invoice.clientId}`}>{invoice.clientName}</Link></p>
      {partPaid ? (
        <div>
          <p className="total">{formatPaise(invoice.owedPaise)}</p>
          <p className="soft">still owed of {formatPaise(invoice.amountPaise)}</p>
        </div>
      ) : (
        <p className="total">{formatPaise(invoice.amountPaise)}</p>
      )}
      <p role="status" className={isLate(invoice) ? 'late' : undefined}>{describeDue(invoice)}</p>
      {invoice.status === 'UNPAID' && (
        <div><button type="button" className="button secondary" onClick={() => setEditing(true)}>Edit</button></div>
      )}
    </>
  )
}
