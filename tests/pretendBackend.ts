import type { Page, Route } from '@playwright/test'
import type { Client, Drafts, Invoice, InvoiceEvent, NewInvoice, Payment, Reply, Today } from '../src/types.ts'
import { daysFromToday } from './dates.ts'

const nothingToday: Today = { latePaise: 0, invoices: [] }
export const drafts: Drafts = {
  tone: 'gentle',
  messages: {
    gentle: "Hi Rohan, hope you're well!\n\nThanks, Asha",
    neutral: 'Hi Rohan, my invoice is late.\n\nThanks, Asha',
    firm: 'Hi Rohan, please pay within 7 days.\n\nThanks, Asha',
  },
}
const headers = { 'Access-Control-Allow-Origin': '*' }

/** Answers the website's API calls inside the browser, so these tests don't need Java or Postgres. */
export async function pretendBackend(page: Page, { setupComplete = false, today = nothingToday } = {}) {
  let account: Record<string, string | boolean | null> = {
    userId: 'test-user',
    email: 'asha@example.com',
    name: 'Asha',
    signOff: setupComplete ? 'Thanks, Asha' : null,
    tone: setupComplete ? 'gentle' : null,
    setupComplete,
  }

  // Answers set on the page win over this one, so it only stops requests that would reach a real backend
  await page.context().route('**/api/v1/**', (route) => route.abort())

  await page.route('**/api/v1/today', (route) =>
    hasToken(route) ? route.fulfill({ headers, json: today }) : route.fulfill({ status: 401, headers }),
  )

  let deleted = false
  await page.route('**/api/v1/me/export', (route) =>
    hasToken(route)
      ? route.fulfill({ headers, json: { account, clients: [], invoices: [] } })
      : route.fulfill({ status: 401, headers }),
  )

  await page.route('**/api/v1/me', async (route) => {
    const request = route.request()

    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    if (request.method() === 'DELETE') {
      deleted = true
      return route.fulfill({ status: 204, headers })
    }
    if (request.method() === 'PUT') {
      const setup = request.postDataJSON()
      if (!setup.name.trim()) {
        return route.fulfill({ status: 400, headers, json: { errors: { name: 'must not be blank' } } })
      }
      account = { ...account, ...setup, setupComplete: true }
    }
    return route.fulfill({ headers, json: account })
  })

  return { isDeleted: () => deleted }
}

/** Keeps clients and invoices like the real backend, including saving a repeated request only once. */
export async function pretendInvoices(page: Page, invoices: Invoice[], clients: Client[] = []) {
  const savedKeys = new Map<string, string>()
  const history = new Map<string, InvoiceEvent[]>()
  const payments = new Map<string, Payment[]>()
  let loseReply = false

  function historyOf({ invoiceId }: Invoice) {
    const events = history.get(invoiceId) ?? [
      { type: 'CREATED', createdAt: '2026-12-01T10:00:00Z', text: null, promisedOn: null },
    ]
    history.set(invoiceId, events)
    return events
  }

  function paymentsOf({ invoiceId, status, amountPaise, paidOn }: Invoice) {
    const paid = payments.get(invoiceId) ?? (status === 'PAID' ? [{ paymentId: 'p0', amountPaise, paidOn: paidOn! }] : [])
    payments.set(invoiceId, paid)
    return paid
  }

  function addEvent(invoice: Invoice, type: InvoiceEvent['type'], text: string | null = null, promisedOn: string | null = null) {
    historyOf(invoice).push({ type, createdAt: new Date().toISOString(), text, promisedOn })
  }

  function detailsOf(invoice: Invoice) {
    return { invoice, payments: paymentsOf(invoice), history: historyOf(invoice) }
  }

  await page.route('**/api/v1/clients', (route) => {
    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    if (route.request().method() === 'GET') {
      const summaries = clients.map((client) => ({ ...client, unpaidPaise: totalUnpaid(invoices, client) }))
      return route.fulfill({ headers, json: summaries })
    }

    const { name } = route.request().postDataJSON()
    const client = { clientId: crypto.randomUUID(), name, contactPerson: null, contact: null, tone: null }
    clients.push(client)
    return route.fulfill({ status: 201, headers, json: client })
  })

  await page.route('**/api/v1/clients/*', (route) => {
    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    const client = clients.find(({ clientId }) => route.request().url().endsWith(`/${clientId}`))!
    client.tone = route.request().postDataJSON().tone
    return route.fulfill({ headers, json: client })
  })

  await page.route('**/api/v1/clients/*/name', (route) => {
    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    const client = clients.find(({ clientId }) => route.request().url().endsWith(`/${clientId}/name`))!
    const { name } = route.request().postDataJSON()
    if (!name) return route.fulfill({ status: 400, headers, json: { errors: { name: 'must not be blank' } } })
    client.name = name
    for (const invoice of invoices) if (invoice.clientId === client.clientId) invoice.clientName = name
    return route.fulfill({ headers, json: client })
  })

  await page.route('**/api/v1/clients/*/contact', (route) => {
    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    const client = clients.find(({ clientId }) => route.request().url().endsWith(`/${clientId}/contact`))!
    const change = route.request().postDataJSON()
    if (change.contact === 'rohan@') {
      return route.fulfill({ status: 400, headers, json: { errors: { contact: 'must be an email or a phone number' } } })
    }
    Object.assign(client, change)
    return route.fulfill({ headers, json: client })
  })

  await page.route('**/api/v1/invoices', (route) => {
    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    if (route.request().method() === 'GET') return route.fulfill({ headers, json: invoices })

    const key = route.request().headers()['idempotency-key']
    const details = route.request().postData()!
    if (savedKeys.has(key)) return route.fulfill({ status: savedKeys.get(key) === details ? 201 : 409, headers, json: {} })

    savedKeys.set(key, details)
    const invoice: NewInvoice = JSON.parse(details)
    const clientName = clients.find((client) => client.clientId === invoice.clientId)!.name
    invoices.unshift({ ...invoice, invoiceId: key, clientName, owedPaise: invoice.amountPaise, status: 'UNPAID', paidOn: null, nextCheckOn: '2099-03-02', version: 1 })
    if (loseReply) {
      loseReply = false
      return route.abort()
    }
    return route.fulfill({ status: 201, headers, json: {} })
  })

  /** Saves a message, a reply or a payment once, and changes its invoice. */
  function saveFollowUp(route: Route, type: InvoiceEvent['type'], changes: Partial<Invoice>) {
    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    const invoice = invoices.find(({ invoiceId }) => route.request().url().includes(`/${invoiceId}/`))!
    if (invoice.status === 'PAID') return route.fulfill({ status: 409, headers, json: {} })

    const key = route.request().headers()['idempotency-key']
    if (!savedKeys.has(key)) {
      savedKeys.set(key, route.request().postData()!)
      Object.assign(invoice, { ...changes, version: invoice.version + 1 })
      const { body, promisedOn } = route.request().postDataJSON()
      addEvent(invoice, type, body, promisedOn)
    }
    if (loseReply) {
      loseReply = false
      return route.abort()
    }
    return route.fulfill({ status: 201, headers, json: detailsOf(invoice) })
  }

  await page.route('**/api/v1/invoices/*/messages', (route) => saveFollowUp(route, 'REMINDER_SENT', { nextCheckOn: '2099-01-01' }))

  await page.route('**/api/v1/invoices/*/replies', (route) => {
    const reply: Reply = route.request().postDataJSON()
    if (reply.promisedOn === '2062-01-01') {
      return route.fulfill({ status: 400, headers, json: { errors: { promisedOn: 'must be from today to a year from now' } } })
    }
    if (reply.type === 'PROMISE') return saveFollowUp(route, 'CLIENT_PROMISED', { nextCheckOn: reply.promisedOn! })
    if (reply.type === 'PROBLEM') return saveFollowUp(route, 'CLIENT_REPORTED_PROBLEM', { nextCheckOn: daysFromToday(7) })
    return saveFollowUp(route, reply.type === 'OTHER' ? 'CLIENT_REPLIED' : 'CLIENT_SAYS_PAID', { nextCheckOn: daysFromToday(0) })
  })

  await page.route('**/api/v1/invoices/*/payments', (route) => {
    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    const invoice = invoices.find(({ invoiceId }) => route.request().url().includes(`/${invoiceId}/`))!
    const { amountPaise, paidOn } = route.request().postDataJSON()
    const repeated = savedKeys.has(route.request().headers()['idempotency-key'])
    if (!repeated && invoice.status === 'UNPAID' && amountPaise > invoice.owedPaise) {
      return route.fulfill({ status: 400, headers, json: { errors: { amountPaise: 'must not be more than what is still owed' } } })
    }
    if (repeated || invoice.status === 'PAID') {
      return route.fulfill({ status: repeated ? 201 : 409, headers, json: repeated ? detailsOf(invoice) : {} })
    }

    paymentsOf(invoice).push({ paymentId: crypto.randomUUID(), amountPaise, paidOn })
    const owedPaise = invoice.owedPaise - amountPaise
    return owedPaise > 0
      ? saveFollowUp(route, 'PART_PAID', { owedPaise, nextCheckOn: daysFromToday(7) })
      : saveFollowUp(route, 'PAID', { owedPaise, status: 'PAID', paidOn })
  })

  await page.route('**/api/v1/invoices/*/payments/*', (route) => {
    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    const invoice = invoices.find(({ invoiceId }) => route.request().url().includes(`/${invoiceId}/`))!
    const paid = paymentsOf(invoice)
    const undone = paid.findIndex(({ paymentId }) => route.request().url().endsWith(`/${paymentId}`))
    if (undone < 0) return route.fulfill({ status: 404, headers, json: {} })

    invoice.owedPaise += paid.splice(undone, 1)[0].amountPaise
    Object.assign(invoice, { status: 'UNPAID', paidOn: null, version: invoice.version + 1 })
    addEvent(invoice, 'REOPENED')
    return route.fulfill({ headers, json: detailsOf(invoice) })
  })

  await page.route('**/api/v1/invoices/*/drafts', (route) => {
    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    const invoice = invoices.find(({ invoiceId }) => route.request().url().includes(`/${invoiceId}/`))!
    if (invoice.status === 'PAID') return route.fulfill({ status: 409, headers, json: {} })
    return route.fulfill({ headers, json: drafts })
  })

  await page.route('**/api/v1/invoices/*', (route) => {
    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    const invoice = invoices.find(({ invoiceId }) => route.request().url().endsWith(`/${invoiceId}`))
    if (!invoice) return route.fulfill({ status: 404, headers, json: {} })

    if (route.request().method() === 'PUT') {
      const { version, ...correction } = route.request().postDataJSON()
      if (version !== invoice.version) return route.fulfill({ status: 409, headers, json: {} })
      if (!correction.work.trim()) {
        return route.fulfill({ status: 400, headers, json: { errors: { work: 'must not be blank' } } })
      }
      const paidPaise = invoice.amountPaise - invoice.owedPaise
      Object.assign(invoice, { ...correction, owedPaise: correction.amountPaise - paidPaise, version: version + 1 })
      addEvent(invoice, 'CORRECTED')
    }
    if (route.request().method() === 'DELETE') {
      invoices.splice(invoices.indexOf(invoice), 1)
      return route.fulfill({ status: 204, headers })
    }
    return route.fulfill({ headers, json: detailsOf(invoice) })
  })

  return {
    addEvent,
    /** Everything that was saved, as it was sent. */
    saved: () => [...savedKeys.values()].map((body) => JSON.parse(body)),
    /** The next invoice, message or reply is saved, but the connection drops before the reply arrives. */
    loseNextReply() {
      loseReply = true
    },
  }
}

function totalUnpaid(invoices: Invoice[], { clientId }: Client) {
  return invoices
    .filter((invoice) => invoice.clientId === clientId && invoice.status === 'UNPAID')
    .reduce((total, invoice) => total + invoice.owedPaise, 0)
}

function hasToken(route: Route) {
  return route.request().headers()['authorization']?.startsWith('Bearer ')
}
