import type { User } from 'firebase/auth'
import { Link } from 'react-router'
import { getInvoices, getToday } from './api'
import { describeUnpaid, isLate, isPastDue } from './dueDate'
import { daysLate, formatDate } from './format'
import InvoiceLinks from './InvoiceLinks'
import InvoiceRow from './InvoiceRow'
import MoneyOwed from './MoneyOwed'
import type { Account, DueInvoice, Invoice, Today } from './types'
import { useLoaded } from './useLoaded'

/** What to do next, depending on the last thing that happened. */
const nextSteps: Record<DueInvoice['lastEvent'], string> = {
  CREATED: 'Send a first reminder',
  PART_PAID: 'Ask for the rest',
  REOPENED: 'Send a reminder',
  REMINDER_SENT: 'No answer yet. Remind them again',
  CLIENT_PROMISED: 'The date they promised has passed',
  CLIENT_REPORTED_PROBLEM: 'Is the problem fixed?',
  CLIENT_SAYS_PAID: "They say it's paid. Check your bank",
  CLIENT_REPLIED: 'They replied. Your turn',
}

const comingUpLimit = 5

export default function TodayPage({ user, account }: { user: User; account: Account }) {
  const { data, error, tryAgain } = useLoaded(loadToday, user)

  return (
    <main className="page">
      <div className="title">
        <h1>Hello, {account.name}</h1>
        <Link to="/records/new" className="button primary">Add invoice</Link>
      </div>
      {error ? (
        <>
          <p role="alert">We couldn't load today's list. Check your connection and try again.</p>
          <button type="button" className="button primary" onClick={tryAgain}>Try again</button>
        </>
      ) : !data ? (
        <p role="status">Loading today's list…</p>
      ) : (
        <>
          {data.totalPaise > 0 && (
            <MoneyOwed
              totalPaise={data.totalPaise}
              clientCount={data.clientCount}
              latePaise={data.today.latePaise}
            />
          )}
          <TodayList today={data.today} />
          {data.comingUp.length > 0 && (
            <>
              <h2>Coming up</h2>
              <InvoiceLinks invoices={data.comingUp} showClient describeNext={describeNextCheck} />
            </>
          )}
        </>
      )}
    </main>
  )
}

/** Coming up is every unpaid invoice to check after today: not late yet, or waiting for the client. The soonest come first. */
async function loadToday(user: User) {
  const [today, invoices] = await Promise.all([getToday(user), getInvoices(user)])
  const unpaid = invoices.filter((invoice) => invoice.status === 'UNPAID')
  const comingUp = unpaid
    .filter((invoice) => daysLate(invoice.nextCheckOn) < 0)
    .sort((a, b) => a.nextCheckOn.localeCompare(b.nextCheckOn))
    .slice(0, comingUpLimit)
  return {
    today,
    comingUp,
    totalPaise: unpaid.reduce((total, invoice) => total + invoice.owedPaise, 0),
    clientCount: new Set(unpaid.map((invoice) => invoice.clientId)).size,
  }
}

function describeNextCheck(invoice: Invoice) {
  return isLate(invoice) ? `Check again on ${formatDate(invoice.nextCheckOn)}` : undefined
}

function TodayList({ today: { latePaise, invoices } }: { today: Today }) {
  return (
    <>
      {invoices.length === 0 ? (
        <>
          <h2>Nobody needs a message today</h2>
          <p className="soft">
            {latePaise > 0
              ? "You've followed up on every late payment."
              : 'When an invoice is late, it appears here.'}
          </p>
        </>
      ) : (
        <>
          <h2>Needs you today</h2>
          <ul className="invoices">
            {invoices.map((invoice) => (
              <li key={invoice.invoiceId}>
                <Link to={`/records/${invoice.invoiceId}`}>
                  <InvoiceRow
                    title={invoice.clientName}
                    detail={invoice.work}
                    due={describeUnpaid(invoice.dueDate)}
                    late={isPastDue(invoice.dueDate)}
                    amountPaise={invoice.owedPaise}
                    fullPaise={invoice.amountPaise}
                    nextStep={nextSteps[invoice.lastEvent]}
                  />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
