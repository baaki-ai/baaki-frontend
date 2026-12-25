import { expect, test, type Page } from '@playwright/test'
import type { Invoice } from '../src/types.ts'
import { pretendBackend, pretendInvoices } from './pretendBackend.ts'
import { continueWithGoogle } from './signIn.ts'

const invoice: Invoice = {
  invoiceId: '1',
  clientId: 'c1',
  clientName: 'Bluepeak Interiors',
  work: 'Website design',
  amountPaise: 4500000,
  dueDate: daysFromToday(-5),
  status: 'UNPAID',
  paidOn: null,
  version: 1,
}
const upcoming: Invoice = { ...invoice, invoiceId: '2', clientName: 'Kettle & Co', amountPaise: 995050, dueDate: '2099-03-01' }
const today: Invoice = { ...invoice, invoiceId: '3', clientName: 'Northline', dueDate: daysFromToday(0) }
const paid: Invoice = { ...invoice, invoiceId: '4', clientName: 'Acme', status: 'PAID', paidOn: '2026-12-26' }

test('shows every invoice, and filters them', async ({ page }) => {
  await pretendInvoices(page, [invoice, upcoming, today, paid])
  await openRecords(page)

  const rows = page.getByRole('listitem')
  await expect(rows).toHaveText([
    'Bluepeak InteriorsWebsite design5 days late₹45,000',
    'Kettle & CoWebsite designDue on 1 Mar 2099₹9,950.50',
    'NorthlineWebsite designDue today₹45,000',
    'AcmeWebsite designPaid on 26 Dec 2026₹45,000',
  ])

  await page.getByText('Paid', { exact: true }).click()
  await expect(rows).toContainText(['Acme'])
  await page.getByText('Unpaid', { exact: true }).click()
  await expect(rows).toContainText(['Bluepeak', 'Kettle', 'Northline'])
})

test('explains an empty list', async ({ page }) => {
  await pretendInvoices(page, [])
  await openRecords(page)

  await expect(page.getByText('No invoices yet')).toBeVisible()
})

test('explains an empty filter', async ({ page }) => {
  await pretendInvoices(page, [invoice])
  await openRecords(page)

  await page.getByText('Paid', { exact: true }).click()
  await expect(page.getByText('No paid invoices.')).toBeVisible()
})

test('can try again after a failure', async ({ page }) => {
  await page.route('**/api/v1/invoices', (route) => route.abort())
  await openRecords(page)
  await expect(page.getByRole('alert')).toContainText("We couldn't load your invoices")

  await page.unroute('**/api/v1/invoices')
  await pretendInvoices(page, [invoice])
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
})

async function openRecords(page: Page) {
  await pretendBackend(page, { setupComplete: true })
  await page.goto('/sign-in')
  await continueWithGoogle(page)
  await page.getByRole('link', { name: 'Records' }).click()
}

/** Today's date moved by some days, as 2027-01-10. */
function daysFromToday(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-')
}
