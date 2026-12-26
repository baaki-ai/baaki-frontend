export type Tone = 'gentle' | 'neutral' | 'firm'

export type Account = {
  userId: string
  email: string
  name: string | null
  signOff: string | null
  tone: Tone | null
  setupComplete: boolean
}

export type Setup = { name: string; signOff: string; tone: Tone }

export type Client = {
  clientId: string
  name: string
  contactPerson: string | null
  contact: string | null
  tone: Tone | null
}

export type ClientSummary = Client & { unpaidPaise: number }

export type NewInvoice = { clientId: string; work: string; amountPaise: number; dueDate: string }

export type Invoice = {
  invoiceId: string
  clientId: string
  clientName: string
  work: string
  amountPaise: number
  dueDate: string
  status: 'UNPAID' | 'PAID'
  paidOn: string | null
  version: number
}

export type InvoiceEvent = { type: 'CREATED' | 'PAID' | 'REOPENED'; createdAt: string }

/** The history is oldest first. */
export type InvoiceDetails = { invoice: Invoice; history: InvoiceEvent[] }
