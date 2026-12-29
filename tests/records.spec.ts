import { expect, test } from '@playwright/test'
import { formatDate } from '../src/format.ts'
import type { Invoice } from '../src/types.ts'
import { daysFromToday } from './dates.ts'
import { pretendInvoices } from './pretendBackend.ts'
import { openWorkspace } from './signIn.ts'

const invoice: Invoice = {
  invoiceId: '1',
  clientId: 'c1',
  clientName: 'Bluepeak Interiors',
  work: 'Website design',
  amountPaise: 4500000,
  owedPaise: 4500000,
  dueDate: daysFromToday(-5),
  status: 'UNPAID',
  paidOn: null,
  nextCheckOn: daysFromToday(-4),
  version: 1,
}
const upcoming: Invoice = { ...invoice, invoiceId: '2', clientName: 'Kettle & Co', amountPaise: 995050, owedPaise: 995050, dueDate: '2099-03-01' }
const today: Invoice = { ...invoice, invoiceId: '3', clientName: 'Northline', dueDate: daysFromToday(0) }
const paid: Invoice = { ...invoice, invoiceId: '4', clientName: 'Acme', status: 'PAID', paidOn: '2026-12-26' }

test('shows every invoice, and filters them', async ({ page }) => {
  await pretendInvoices(page, [invoice, upcoming, today, paid])
  await openWorkspace(page, 'Records')

  const rows = page.getByRole('listitem')
  await expect(rows).toHaveText([
    `Bluepeak InteriorsWebsite designDue on ${formatDate(invoice.dueDate)} · 5 days late₹45,000`,
    'Kettle & CoWebsite designDue on 1 Mar 2099₹9,950.50',
    'NorthlineWebsite designDue today₹45,000',
    'AcmeWebsite designPaid on 26 Dec 2026₹45,000',
  ])
  // Only a late invoice stands out in red
  await expect(page.getByText('5 days late')).toHaveCSS('color', 'rgb(169, 20, 44)')
  await expect(page.getByText('Due today')).not.toHaveCSS('color', 'rgb(169, 20, 44)')

  await page.getByText('Paid', { exact: true }).click()
  await expect(rows).toContainText(['Acme'])
  await page.getByText('Unpaid', { exact: true }).click()
  await expect(rows).toContainText(['Bluepeak', 'Kettle', 'Northline'])
})

test('shows what is still owed of a part-paid invoice', async ({ page }) => {
  await pretendInvoices(page, [{ ...invoice, owedPaise: 2500000 }])
  await openWorkspace(page, 'Records')

  await expect(page.getByRole('listitem')).toContainText('₹25,000of ₹45,000')
})

test('explains an empty list', async ({ page }) => {
  await pretendInvoices(page, [])
  await openWorkspace(page, 'Records')

  await expect(page.getByText('No invoices yet')).toBeVisible()
})

test('explains an empty filter', async ({ page }) => {
  await pretendInvoices(page, [invoice])
  await openWorkspace(page, 'Records')

  await page.getByText('Paid', { exact: true }).click()
  await expect(page.getByText('No paid invoices.')).toBeVisible()
})

test('can try again after a failure', async ({ page }) => {
  await page.route('**/api/v1/invoices', (route) => route.abort())
  await openWorkspace(page, 'Records')
  await expect(page.getByRole('alert')).toContainText("We couldn't load your invoices")

  await page.unroute('**/api/v1/invoices')
  await pretendInvoices(page, [invoice])
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
})
