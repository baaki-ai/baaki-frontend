import type { User } from 'firebase/auth'
import { useState } from 'react'
import { Link } from 'react-router'
import { getInvoices } from './api'
import { daysLate, formatDate } from './format'
import InvoiceRow from './InvoiceRow'
import { useLoaded } from './useLoaded'
import type { Invoice } from './types'

const filters = ['All', 'Unpaid', 'Paid'] as const
type Filter = (typeof filters)[number]

export default function RecordsPage({ user }: { user: User }) {
  const { data: invoices, failed, tryAgain } = useLoaded(getInvoices, user)

  return (
    <main className="page">
      <div className="title">
        <h1>Your records</h1>
        <Link to="/records/new" className="button primary">Add invoice</Link>
      </div>
      {failed ? (
        <>
          <p role="alert">We couldn't load your invoices. Check your connection and try again.</p>
          <button type="button" className="button primary" onClick={tryAgain}>Try again</button>
        </>
      ) : !invoices ? (
        <p role="status">Loading your invoices…</p>
      ) : invoices.length === 0 ? (
        <p className="soft">No invoices yet. Every invoice you add, paid or unpaid, will be here.</p>
      ) : (
        <InvoiceList invoices={invoices} />
      )}
    </main>
  )
}

function InvoiceList({ invoices }: { invoices: Invoice[] }) {
  const [filter, setFilter] = useState<Filter>('All')
  const shown = invoices.filter((invoice) => filter === 'All' || invoice.status === filter.toUpperCase())

  return (
    <>
      <fieldset>
        <legend>Show</legend>
        {filters.map((choice) => (
          <label key={choice} className="choice">
            <input type="radio" name="filter" checked={filter === choice} onChange={() => setFilter(choice)} />
            {choice}
          </label>
        ))}
      </fieldset>
      {shown.length === 0 && <p className="soft">No {filter.toLowerCase()} invoices.</p>}
      <ul className="invoices">
        {shown.map((invoice) => (
          <li key={invoice.invoiceId}>
            <InvoiceRow
              client={invoice.clientName}
              work={invoice.work}
              due={describeDue(invoice)}
              late={isLate(invoice)}
              amountPaise={invoice.amountPaise}
            />
          </li>
        ))}
      </ul>
    </>
  )
}

function isLate(invoice: Invoice) {
  return invoice.status === 'UNPAID' && daysLate(invoice.dueDate) > 0
}

function describeDue({ status, paidOn, dueDate }: Invoice) {
  if (status === 'PAID') return `Paid on ${formatDate(paidOn!)}`
  const late = daysLate(dueDate)
  if (late === 0) return 'Due today'
  if (late < 0) return `Due on ${formatDate(dueDate)}`
  return late === 1 ? '1 day late' : `${late} days late`
}
