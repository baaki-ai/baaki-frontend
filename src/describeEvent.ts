import { formatDate } from './format'
import type { InvoiceEvent } from './types'

const names: Record<InvoiceEvent['type'], string> = {
  CREATED: 'Invoice added',
  CORRECTED: 'Invoice corrected',
  PART_PAID: 'Part of it was paid',
  PAID: 'Paid in full',
  REOPENED: 'Payment undone',
  REMINDER_SENT: 'Reminder sent',
  CLIENT_PROMISED: 'Client promised to pay',
  CLIENT_REPORTED_PROBLEM: 'Client reported a problem',
  CLIENT_SAYS_PAID: "Client says it's paid",
  CLIENT_REPLIED: 'Client replied',
}

export function describeEvent({ type, promisedOn }: InvoiceEvent) {
  return promisedOn ? `${names[type]} by ${formatDate(promisedOn)}` : names[type]
}
