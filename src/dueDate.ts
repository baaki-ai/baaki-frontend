import { daysLate, formatDate } from './format'
import type { Invoice } from './types'

export function isPastDue(dueDate: string) {
  return daysLate(dueDate) > 0
}

export function isLate(invoice: Invoice) {
  return invoice.status === 'UNPAID' && isPastDue(invoice.dueDate)
}

export function describeDue({ status, paidOn, dueDate }: Invoice) {
  return status === 'PAID' ? `Paid on ${formatDate(paidOn!)}` : describeUnpaid(dueDate)
}

export function describeUnpaid(dueDate: string) {
  const late = daysLate(dueDate)
  if (late === 0) return 'Due today'
  const due = `Due on ${formatDate(dueDate)}`
  if (late < 0) return due
  return `${due} · ${late === 1 ? '1 day late' : `${late} days late`}`
}
