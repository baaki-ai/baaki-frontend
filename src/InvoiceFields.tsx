import type { InvalidFields } from './api'
import TextField from './TextField'

export type InvoiceForm = { work: string; amount: string; dueDate: string }

type InvoiceFieldsProps = {
  form: InvoiceForm
  wrong: InvalidFields['messages']
  onChange: (changes: Partial<InvoiceForm>) => void
}

/** The details that can still be corrected after an invoice is added. */
export default function InvoiceFields({ form, wrong, onChange }: InvoiceFieldsProps) {
  return (
    <>
      <TextField
        id="work"
        label="What was the work?"
        value={form.work}
        error={wrong.work}
        maxLength={200}
        onChange={(work) => onChange({ work })}
      />
      <TextField
        id="amount"
        label="Amount in rupees"
        value={form.amount}
        error={wrong.amountPaise}
        inputMode="decimal"
        onChange={(amount) => onChange({ amount })}
      />
      <TextField
        id="dueDate"
        label="Payment due on"
        value={form.dueDate}
        error={wrong.dueDate}
        type="date"
        min="2000-01-01"
        max="2099-12-31"
        onChange={(dueDate) => onChange({ dueDate })}
      />
    </>
  )
}
