import { expect, test, type Route } from '@playwright/test'
import { formatDate } from '../src/format.ts'
import type { DueInvoice, Invoice } from '../src/types.ts'
import { daysFromToday } from './dates.ts'
import { pretendInvoices } from './pretendBackend.ts'
import { openWorkspace } from './signIn.ts'

const invoice: DueInvoice = {
  invoiceId: 'i1',
  clientName: 'Northline Events',
  work: 'Event branding',
  amountPaise: 7200000,
  owedPaise: 7200000,
  dueDate: daysFromToday(-62),
  lastEvent: 'CREATED',
}
const { lastEvent: _, ...details } = invoice
const saved: Invoice = {
  ...details,
  clientId: 'c1',
  status: 'UNPAID',
  paidOn: null,
  nextCheckOn: daysFromToday(-61),
  version: 1,
}

test('shows who needs attention, and why', async ({ page }) => {
  await pretendInvoices(page, [])
  const steps: [DueInvoice['lastEvent'], string][] = [
    ['CREATED', 'Send a first reminder'],
    ['PART_PAID', 'Ask for the rest'],
    ['REOPENED', 'Send a reminder'],
    ['REMINDER_SENT', 'No answer yet. Remind them again'],
    ['CLIENT_PROMISED', 'The date they promised has passed'],
    ['CLIENT_REPORTED_PROBLEM', 'Is the problem fixed?'],
    ['CLIENT_SAYS_PAID', "They say it's paid. Check your bank"],
    ['CLIENT_REPLIED', 'They replied. Your turn'],
  ]
  const invoices = steps.map(([lastEvent]) => ({ ...invoice, invoiceId: lastEvent, lastEvent }))
  await openWorkspace(page, 'Today', { latePaise: 13550000, invoices })

  await expect(page.getByRole('listitem')).toHaveText(
    steps.map(([, step]) => `Northline EventsEvent brandingDue on ${formatDate(invoice.dueDate)} · 62 days late${step}₹72,000`),
  )
})

test('counts only what is still owed', async ({ page }) => {
  await pretendInvoices(page, [{ ...saved, owedPaise: 2200000 }])
  await openWorkspace(page, 'Today', {
    latePaise: 2200000,
    invoices: [{ ...invoice, owedPaise: 2200000, lastEvent: 'PART_PAID' }],
  })

  await expect(page.getByText('Total owed to you').locator('..')).toContainText('₹22,000')
  await expect(page.getByRole('listitem')).toContainText('Ask for the rest₹22,000of ₹72,000')
})

test('opens the invoice', async ({ page }) => {
  await pretendInvoices(page, [saved])
  await openWorkspace(page, 'Today', { latePaise: 7200000, invoices: [invoice] })
  await page.getByRole('link', { name: 'Northline Events' }).click()

  await expect(page.getByRole('heading', { name: 'Event branding' })).toBeVisible()
})

test('shows what is coming up, the soonest first', async ({ page }) => {
  const upcoming = { ...saved, invoiceId: 'i2', work: 'Logo', dueDate: '2099-03-01', nextCheckOn: '2099-03-02' }
  const waiting = { ...saved, invoiceId: 'i3', work: 'Poster', nextCheckOn: '2098-01-01' }
  const paid: Invoice = { ...saved, invoiceId: 'i4', work: 'Menu', status: 'PAID', paidOn: '2026-12-26' }
  // Paid while the page was loading: today's list already left it out, but this answer is older
  const justPaid = { ...saved, invoiceId: 'i5', work: 'Flyer', nextCheckOn: daysFromToday(0) }
  await pretendInvoices(page, [upcoming, waiting, paid, justPaid, saved])
  await openWorkspace(page, 'Today', { latePaise: 14400000, invoices: [invoice] })

  await expect(page.getByRole('heading', { name: 'Coming up' })).toBeVisible()
  // Four unpaid invoices of one client. The paid one doesn't count
  await expect(page.getByText('₹2,88,000')).toBeVisible()
  await expect(page.getByText('from 1 client', { exact: true })).toBeVisible()
  await expect(page.getByText('₹1,44,000')).toBeVisible()
  await expect(page.getByRole('listitem')).toContainText([
    'Event branding',
    'Poster',
    'LogoDue on 1 Mar 2099₹72,000',
  ])
  await expect(page.getByRole('listitem').nth(1)).toContainText('62 days lateCheck again on 1 Jan 2098')
})

test('explains an empty list when nothing is late', async ({ page }) => {
  await pretendInvoices(page, [])
  await openWorkspace(page, 'Today')

  await expect(page.getByRole('heading', { name: 'Nobody needs a message today' })).toBeVisible()
  await expect(page.getByText('When an invoice is late, it appears here.')).toBeVisible()
  await expect(page.getByText('Late payments')).toBeHidden()
  await expect(page.getByText('Total owed to you')).toBeHidden()
})

test('still shows the totals when every client has been messaged', async ({ page }) => {
  await pretendInvoices(page, [{ ...saved, owedPaise: 2000000, nextCheckOn: '2099-01-01' }])
  await openWorkspace(page, 'Today', { latePaise: 1850000, invoices: [] })

  await expect(page.getByText('₹18,500')).toBeVisible()
  await expect(page.getByText("You've followed up on every late payment")).toBeVisible()
})

test('can try again after a failure', async ({ page }) => {
  await pretendInvoices(page, [])
  await openWorkspace(page, 'Records')
  const fail = (route: Route) => route.abort()
  await page.route('**/api/v1/today', fail)
  await page.getByRole('link', { name: 'Today' }).click()
  await expect(page.getByRole('alert')).toContainText("We couldn't load today's list")

  await page.unroute('**/api/v1/today', fail)
  await page.getByRole('button', { name: 'Try again' }).click()

  await expect(page.getByRole('heading', { name: 'Nobody needs a message today' })).toBeVisible()
})
