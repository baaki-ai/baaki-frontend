import { useState, type FormEvent } from 'react'
import { InvalidFields } from './api'
import { amountHelp, formatPaise, parseRupees, today } from './format'
import TextField from './TextField'
import type { NewPayment } from './types'
import { useRequestKey } from './useRequestKey'

type PaymentFormProps = {
  owedPaise: number
  /** Rejects when it couldn't be saved. */
  onSave: (requestKey: string, payment: NewPayment) => Promise<void>
  onCancel: () => void
}

/** Starts with everything that is owed, arriving today, because that is the most common payment. */
export default function PaymentForm({ owedPaise, onSave, onCancel }: PaymentFormProps) {
  const [amount, setAmount] = useState(formatPaise(owedPaise).replace('₹', ''))
  const [paidOn, setPaidOn] = useState(today)
  const requestKey = useRequestKey()
  const [wrong, setWrong] = useState<InvalidFields['messages']>({})
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)

  const amountPaise = parseRupees(amount)
  const leftPaise = owedPaise - (amountPaise ?? 0)

  async function save(event: FormEvent) {
    event.preventDefault()
    setWrong({})
    setFailed(false)
    if (amountPaise === undefined) {
      setWrong({ amountPaise: amountHelp })
      return
    }
    setSaving(true)
    try {
      const payment = { amountPaise, paidOn }
      await onSave(requestKey(payment), payment)
    } catch (e) {
      if (e instanceof InvalidFields) setWrong(e.messages)
      else setFailed(true)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save}>
      <TextField
        id="paymentAmount"
        label="How much arrived, in rupees?"
        value={amount}
        error={wrong.amountPaise}
        inputMode="decimal"
        onChange={setAmount}
      />
      <TextField
        id="paidOn"
        label="When did it arrive?"
        value={paidOn}
        error={wrong.paidOn}
        type="date"
        min="2000-01-01"
        max={today()}
        onChange={setPaidOn}
      />
      {amountPaise !== undefined && leftPaise >= 0 && (
        <p className="soft">
          {leftPaise === 0 ? 'This closes the invoice.' : `${formatPaise(leftPaise)} will still be owed.`}
        </p>
      )}
      {failed && (
        <p className="error" role="alert">
          We couldn't save this. Check your connection and try again. It won't be added twice.
        </p>
      )}
      <div className="actions">
        <button type="submit" className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save payment'}</button>
        <button type="button" className="button secondary" disabled={saving} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
