import type { User } from 'firebase/auth'
import type {
  Account,
  Client,
  ClientSummary,
  Correction,
  Drafts,
  Invoice,
  InvoiceDetails,
  NewInvoice,
  NewPayment,
  Reply,
  SentMessage,
  Setup,
  Today,
  Tone,
} from './types'

/** The backend refused some fields. Holds its message for each one. */
export class InvalidFields extends Error {
  readonly messages: Partial<Record<string, string>>

  constructor(messages: Partial<Record<string, string>>) {
    super('Some fields are not valid')
    this.messages = messages
  }
}

/** The request doesn't fit what is already saved. */
export class Conflict extends Error {}

export class NotFound extends Error {}

/** The first call for a new person also creates their account. */
export async function getAccount(user: User): Promise<Account> {
  return callApi(user, 'GET', '/api/v1/me')
}

export async function saveSetup(user: User, setup: Setup): Promise<Account> {
  return callApi(user, 'PUT', '/api/v1/me', setup)
}

/** Everything the user saved. */
export async function exportData(user: User): Promise<object> {
  return callApi(user, 'GET', '/api/v1/me/export')
}

/** Deletes everything the user saved. Repeating it is fine. */
export async function deleteAccount(user: User): Promise<void> {
  return callApi(user, 'DELETE', '/api/v1/me')
}

/** The most overdue first. */
export async function getToday(user: User): Promise<Today> {
  return callApi(user, 'GET', '/api/v1/today')
}

/** Newest first. */
export async function getInvoices(user: User): Promise<Invoice[]> {
  return callApi(user, 'GET', '/api/v1/invoices')
}

export async function getClients(user: User): Promise<ClientSummary[]> {
  return callApi(user, 'GET', '/api/v1/clients')
}

/** Without a tone, the client follows the user's usual one. */
export async function setClientTone(user: User, clientId: string, tone: Tone | null): Promise<Client> {
  return callApi(user, 'PATCH', `/api/v1/clients/${clientId}`, { tone })
}

export async function renameClient(user: User, clientId: string, name: string): Promise<Client> {
  return callApi(user, 'PUT', `/api/v1/clients/${clientId}/name`, { name })
}

/** Null clears a value. */
export async function saveContact(
  user: User,
  clientId: string,
  contactPerson: string | null,
  contact: string | null,
): Promise<Client> {
  return callApi(user, 'PUT', `/api/v1/clients/${clientId}/contact`, { contactPerson, contact })
}

export async function addClient(user: User, name: string): Promise<Client> {
  return callApi(user, 'POST', '/api/v1/clients', { name })
}

/** Repeating a request with the same key saves the invoice only once. */
export async function addInvoice(user: User, requestKey: string, invoice: NewInvoice): Promise<void> {
  await callApi(user, 'POST', '/api/v1/invoices', invoice, { 'Idempotency-Key': requestKey })
}

export async function getInvoice(user: User, invoiceId: string): Promise<InvoiceDetails> {
  return callApi(user, 'GET', `/api/v1/invoices/${encodeURIComponent(invoiceId)}`)
}

/** Fails with a Conflict once the invoice is paid. */
export async function getDrafts(user: User, invoiceId: string): Promise<Drafts> {
  return callApi(user, 'GET', `/api/v1/invoices/${invoiceId}/drafts`)
}

/** Saves what the user sent. Repeating a request with the same key saves it only once. */
export async function recordSent(
  user: User,
  requestKey: string,
  invoiceId: string,
  message: SentMessage,
): Promise<InvoiceDetails> {
  return callApi(user, 'POST', `/api/v1/invoices/${invoiceId}/messages`, message, { 'Idempotency-Key': requestKey })
}

/** Saves what the client answered. Repeating a request with the same key saves it only once. */
export async function saveReply(
  user: User,
  requestKey: string,
  invoiceId: string,
  reply: Reply,
): Promise<InvoiceDetails> {
  return callApi(user, 'POST', `/api/v1/invoices/${invoiceId}/replies`, reply, { 'Idempotency-Key': requestKey })
}

/** Closes the invoice once nothing is owed. Repeating a request with the same key saves the payment only once. */
export async function addPayment(
  user: User,
  requestKey: string,
  invoiceId: string,
  payment: NewPayment,
): Promise<InvoiceDetails> {
  return callApi(user, 'POST', `/api/v1/invoices/${invoiceId}/payments`, payment, { 'Idempotency-Key': requestKey })
}

/** Opens the invoice again if it was closed. */
export async function undoPayment(user: User, invoiceId: string, paymentId: string): Promise<InvoiceDetails> {
  return callApi(user, 'DELETE', `/api/v1/invoices/${invoiceId}/payments/${paymentId}`)
}

/** Sends the version the user is looking at, so a change made elsewhere isn't overwritten. */
export async function correctInvoice(user: User, invoice: Invoice, correction: Correction): Promise<InvoiceDetails> {
  return callApi(user, 'PUT', `/api/v1/invoices/${invoice.invoiceId}`, { ...correction, version: invoice.version })
}

export async function deleteInvoice(user: User, invoiceId: string): Promise<void> {
  await callApi(user, 'DELETE', `/api/v1/invoices/${invoiceId}`)
}

let unfinishedSaves: Promise<unknown> = Promise.resolve()

/** Loading waits for saves already on their way, so opening a page right after saving never shows old details. */
async function callApi(user: User, method: string, path: string, body?: object, headers?: Record<string, string>) {
  if (method === 'GET') {
    await unfinishedSaves
    return send(user, method, path)
  }
  const save = send(user, method, path, body, headers)
  unfinishedSaves = Promise.allSettled([unfinishedSaves, save])
  return save
}

async function send(user: User, method: string, path: string, body?: object, headers?: Record<string, string>) {
  const response = await fetch(import.meta.env.VITE_API_URL + path, {
    method,
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      ...(body && { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body && JSON.stringify(body),
  })
  if (response.status === 400) {
    const { errors } = await response.json()
    if (errors) throw new InvalidFields(errors)
  }
  // Opening an address with a broken ID gets a 400
  if (response.status === 404 || (response.status === 400 && method === 'GET')) throw new NotFound()
  if (response.status === 409) throw new Conflict()
  if (!response.ok) {
    throw new Error(`${method} ${path} failed with status ${response.status}`)
  }
  // 204 means there's nothing to read
  return response.status === 204 ? undefined : response.json()
}
