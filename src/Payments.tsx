import type { User } from 'firebase/auth'
import { useState } from 'react'
import { addPayment, Conflict, NotFound, undoPayment } from './api'
import { formatDate, formatPaise } from './format'
import PaymentForm from './PaymentForm'
import type { InvoiceDetails, NewPayment, Payment } from './types'

type PaymentsProps = {
  user: User
  details: InvoiceDetails
  onChanged: (details: InvoiceDetails) => void
  onReload: () => void
}

export default function Payments({ user, details: { invoice, payments }, onChanged, onReload }: PaymentsProps) {
  const [step, setStep] = useState<'closed' | 'adding' | 'saved'>('closed')
  const [undoing, setUndoing] = useState(false)
  const [problem, setProblem] = useState<'failed' | 'changedElsewhere'>()

  async function add(requestKey: string, payment: NewPayment) {
    try {
      onChanged(await addPayment(user, requestKey, invoice.invoiceId, payment))
      setStep('saved')
    } catch (e) {
      if (!isChangedElsewhere(e)) throw e
      setProblem('changedElsewhere')
    }
  }

  async function undo(payment: Payment) {
    setStep('closed')
    setProblem(undefined)
    setUndoing(true)
    try {
      onChanged(await undoPayment(user, invoice.invoiceId, payment.paymentId))
    } catch (e) {
      setProblem(isChangedElsewhere(e) ? 'changedElsewhere' : 'failed')
    } finally {
      setUndoing(false)
    }
  }

  function loadLatest() {
    setStep('closed')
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
      {(payments.length > 0 || step === 'adding') && <h2>Payments</h2>}
      {payments.length > 0 && (
        <ul className="payments" aria-label="Payments">
          {payments.map((payment) => (
            <li key={payment.paymentId}>
              <span><strong>{formatPaise(payment.amountPaise)}</strong> on {formatDate(payment.paidOn)}</span>
              <button type="button" className="button secondary" disabled={undoing} onClick={() => undo(payment)}>
                Undo
              </button>
            </li>
          ))}
        </ul>
      )}
      {problem === 'failed' && (
        <p className="error" role="alert">We couldn't undo this. Check your connection and try again.</p>
      )}
      {step === 'saved' && <p role="status">Payment saved.</p>}
      {step === 'adding' ? (
        <PaymentForm owedPaise={invoice.owedPaise} onSave={add} onCancel={() => setStep('closed')} />
      ) : (
        invoice.status === 'UNPAID' && (
          <div>
            <button type="button" className="button secondary" onClick={() => setStep('adding')}>Add a payment</button>
          </div>
        )
      )}
    </>
  )
}

/** Paid or deleted in another tab, or the payment was already undone there. */
function isChangedElsewhere(e: unknown) {
  return e instanceof Conflict || e instanceof NotFound
}
