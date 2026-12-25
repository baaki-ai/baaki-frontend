import { daysLate, formatDate } from './format'
import type { Invoice } from './types'

export function isLate(invoice: Invoice) {
  return invoice.status === 'UNPAID' && daysLate(invoice.dueDate) > 0
}

export function describeDue({ status, paidOn, dueDate }: Invoice) {
  if (status === 'PAID') return `Paid on ${formatDate(paidOn!)}`
  const late = daysLate(dueDate)
  if (late === 0) return 'Due today'
  if (late < 0) return `Due on ${formatDate(dueDate)}`
  return late === 1 ? '1 day late' : `${late} days late`
}
