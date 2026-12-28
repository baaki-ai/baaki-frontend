import type { User } from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { Conflict, correctInvoice, InvalidFields, NotFound } from './api'
import { amountHelp, formatPaise, parseRupees } from './format'
import InvoiceFields, { type InvoiceForm } from './InvoiceFields'
import type { Invoice, InvoiceDetails } from './types'

type EditInvoiceProps = {
  user: User
  invoice: Invoice
  onSaved: (details: InvoiceDetails) => void
  onCancel: () => void
  onReload: () => void
}

export default function EditInvoice({ user, invoice, onSaved, onCancel, onReload }: EditInvoiceProps) {
  const [form, setForm] = useState<InvoiceForm>({
    work: invoice.work,
    amount: formatPaise(invoice.amountPaise).replace('₹', ''),
    dueDate: invoice.dueDate,
  })
  const [wrong, setWrong] = useState<InvalidFields['messages']>({})
  const [problem, setProblem] = useState<'failed' | 'changedElsewhere'>()
  const [saving, setSaving] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    setWrong({})
    setProblem(undefined)
    const amountPaise = parseRupees(form.amount)
    if (amountPaise === undefined) {
      setWrong({ amountPaise: amountHelp })
      return
    }
    setSaving(true)
    try {
      onSaved(await correctInvoice(user, invoice, { work: form.work, amountPaise, dueDate: form.dueDate }))
    } catch (e) {
      if (e instanceof InvalidFields) setWrong(e.messages)
      else setProblem(e instanceof Conflict || e instanceof NotFound ? 'changedElsewhere' : 'failed')
      setSaving(false)
    }
  }

  return (
    <>
      <h1>Edit invoice</h1>
      <form onSubmit={save}>
        <InvoiceFields form={form} wrong={wrong} onChange={(changes) => setForm({ ...form, ...changes })} />
        {problem === 'failed' && (
          <p className="error" role="alert">We couldn't save this. Check your connection and try again.</p>
        )}
        {problem === 'changedElsewhere' ? (
          <>
            <p className="error" role="alert">
              This invoice was changed somewhere else, so nothing was saved. What you typed is still here, until you
              load the latest.
            </p>
            <div><button type="button" className="button primary" onClick={onReload}>Show the latest</button></div>
          </>
        ) : (
          <div className="actions">
            <button type="submit" className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
            <button type="button" className="button secondary" disabled={saving} onClick={onCancel}>Cancel</button>
          </div>
        )}
      </form>
    </>
  )
}
