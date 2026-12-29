import type { User } from 'firebase/auth'
import { useCallback, useEffect, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { getClients, getInvoice, NotFound } from './api'
import { describeEvent } from './describeEvent'
import { isLate } from './dueDate'
import { daysLate, formatDate, formatPaise, formatTime, today } from './format'
import { formatContact } from './phone'
import type { Account, Client, InvoiceDetails, InvoiceEvent } from './types'
import { useLoaded } from './useLoaded'

const portal = 'https://odr.msme.gov.in'

/** Everything else in the timeline is about the user's own records. */
const conversation: InvoiceEvent['type'][] = [
  'REMINDER_SENT',
  'CLIENT_PROMISED',
  'CLIENT_REPORTED_PROBLEM',
  'CLIENT_SAYS_PAID',
  'CLIENT_REPLIED',
]

export default function ClaimPackPage({ user, account }: { user: User; account: Account }) {
  const { invoiceId } = useParams()
  const load = useCallback((user: User) => loadPack(user, invoiceId!), [invoiceId])
  const { data, error, tryAgain } = useLoaded(load, user)

  return (
    <main className="page">
      <Link to={`/records/${invoiceId}`} className="back">← Back to the invoice</Link>
      {error instanceof NotFound ? (
        <h1>We couldn't find this invoice</h1>
      ) : error ? (
        <>
          <p role="alert">We couldn't load the claim pack. Check your connection and try again.</p>
          <button type="button" className="button primary" onClick={tryAgain}>Try again</button>
        </>
      ) : !data ? (
        <p role="status">Loading the claim pack…</p>
      ) : !isLate(data.details.invoice) ? (
        <>
          <h1>Claim pack</h1>
          <p>This invoice isn't late, so there's nothing to claim.</p>
        </>
      ) : (
        <>
          <Checklist client={data.client} />
          <Pack account={account} client={data.client} details={data.details} />
        </>
      )}
    </main>
  )
}

/** What the user must do. It isn't printed, because the PDF may be sent to the government. */
function Checklist({ client }: { client: Client }) {
  const hasPhone = client.contact && !client.contact.includes('@')

  return (
    <section className="page-part not-printed">
      <h1>Claim pack</h1>
      <p>
        If a client doesn't pay, a small business can file a claim on the{' '}
        <a href={portal} target="_blank" rel="noreferrer">government's dispute portal</a>. You file it yourself. Baaki
        puts what you've saved into one PDF, but can't say if you'll win.
      </p>
      <h2>You also need</h2>
      <ul>
        <li>
          <strong>A Udyam number.</strong> The portal is only for micro and small businesses registered on Udyam. The
          government says you must have registered before the date of the invoice.
        </li>
        {!hasPhone && (
          <li>
            <strong>Your client's mobile number.</strong> The portal asks for it.{' '}
            <Link to={`/clients/${client.clientId}`}>Add it to {client.name}</Link>
          </li>
        )}
        <li><strong>The invoice you sent,</strong> and the work order, agreement or email where they agreed to the work.</li>
        <li><strong>Proof that you delivered the work,</strong> such as an email with the files.</li>
        <li><strong>Screenshots of your chats.</strong> The PDF shows what you saved in Baaki, which isn't proof on its own.</li>
        <li><strong>Your signature and an ID.</strong></li>
        <li><strong>The interest you're owed.</strong> The portal asks for it, and Baaki doesn't work it out.</li>
      </ul>
      <p className="soft">This isn't legal advice. Check the portal for the latest rules before you file.</p>
      <div>
        <button type="button" className="button primary" onClick={() => window.print()}>Save as PDF</button>
      </div>
      <p className="soft">In the window that opens, choose “Save as PDF” as the printer.</p>
    </section>
  )
}

type PackProps = { account: Account; client: Client; details: InvoiceDetails }

function Pack({ account, client, details: { invoice, payments, history } }: PackProps) {
  const messages = history.filter(({ type }) => conversation.includes(type))
  const late = daysLate(invoice.dueDate)

  // Browsers suggest the page's title as the PDF's name
  useEffect(() => {
    const before = document.title
    document.title = `Unpaid invoice - ${invoice.clientName} - ${invoice.work}`
    return () => {
      document.title = before
    }
  }, [invoice.clientName, invoice.work])

  return (
    <article className="page-part pack" aria-label="What the PDF shows">
      <h2>Unpaid invoice</h2>
      <p className="soft">Prepared on {formatDate(today())}</p>
      <dl>
        <Row name="From">{account.name}, {account.email}</Row>
        <Row name="Client">{client.name}</Row>
        {client.contactPerson && <Row name="Contact person">{client.contactPerson}</Row>}
        {client.contact && <Row name="Contact">{formatContact(client.contact)}</Row>}
        <Row name="Work">{invoice.work}</Row>
        <Row name="Invoice amount">{formatPaise(invoice.amountPaise)}</Row>
        <Row name="Payment was due on">{formatDate(invoice.dueDate)}, {late === 1 ? '1 day ago' : `${late} days ago`}</Row>
        <Row name="Paid so far">{formatPaise(invoice.amountPaise - invoice.owedPaise)}</Row>
        <Row name="Still owed"><strong>{formatPaise(invoice.owedPaise)}</strong></Row>
      </dl>
      {payments.length > 0 && (
        <>
          <h3>Payments received</h3>
          <ul aria-label="Payments received">
            {payments.map(({ paymentId, amountPaise, paidOn }) => (
              <li key={paymentId}>{formatPaise(amountPaise)} on {formatDate(paidOn)}</li>
            ))}
          </ul>
        </>
      )}
      <h3>Messages</h3>
      {messages.length === 0 ? (
        <p>No messages were saved.</p>
      ) : (
        <>
          <p className="soft">Saved in Baaki by {account.name}. Each time is when it was saved.</p>
          <ol className="conversation" aria-label="Messages">
            {messages.map((event) => (
              <li key={event.createdAt}>
                <strong>{describeEvent(event)}</strong>
                <time dateTime={event.createdAt}>{formatTime(event.createdAt)}</time>
                {event.text && <p className="message">{event.text}</p>}
              </li>
            ))}
          </ol>
        </>
      )}
    </article>
  )
}

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  )
}

async function loadPack(user: User, invoiceId: string) {
  const [details, clients] = await Promise.all([getInvoice(user, invoiceId), getClients(user)])
  const client = clients.find(({ clientId }) => clientId === details.invoice.clientId)
  if (!client) throw new NotFound()
  return { details, client }
}
