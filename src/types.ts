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

/** The client can't be changed. */
export type Correction = Omit<NewInvoice, 'clientId'>

export type Invoice = {
  invoiceId: string
  clientId: string
  clientName: string
  work: string
  amountPaise: number
  /** What is left after the payments so far. */
  owedPaise: number
  dueDate: string
  status: 'UNPAID' | 'PAID'
  paidOn: string | null
  nextCheckOn: string
  version: number
}

export type InvoiceEvent = {
  type:
    | 'CREATED'
    | 'CORRECTED'
    | 'PART_PAID'
    | 'PAID'
    | 'REOPENED'
    | 'REMINDER_SENT'
    | 'CLIENT_PROMISED'
    | 'CLIENT_REPORTED_PROBLEM'
    | 'CLIENT_SAYS_PAID'
    | 'CLIENT_REPLIED'
  createdAt: string
  /** What the user sent, or what the client replied. */
  text: string | null
  /** Only for a promise. */
  promisedOn: string | null
}

/** The date is the day the money arrived. */
export type NewPayment = { amountPaise: number; paidOn: string }

export type Payment = NewPayment & { paymentId: string }

/** Both lists are oldest first. */
export type InvoiceDetails = { invoice: Invoice; payments: Payment[]; history: InvoiceEvent[] }

/** The tone is the one to show first. */
export type Drafts = { tone: Tone; messages: Record<Tone, string> }

export type SentMessage = { tone: Tone; body: string }

/** The date is only for a promise. */
export type Reply = {
  type: 'PROMISE' | 'PROBLEM' | 'SAYS_PAID' | 'OTHER'
  body: string
  promisedOn: string | null
}

export type DueInvoice = Pick<Invoice, 'invoiceId' | 'clientName' | 'work' | 'amountPaise' | 'owedPaise' | 'dueDate'> & {
  lastEvent: Exclude<InvoiceEvent['type'], 'PAID' | 'CORRECTED'>
}

/** The total also covers late invoices that are waiting for a client and aren't in the list. */
export type Today = { latePaise: number; invoices: DueInvoice[] }
