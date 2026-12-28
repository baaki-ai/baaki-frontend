import { expect, test } from '@playwright/test'
import type { Client, Invoice } from '../src/types.ts'
import { pretendInvoices } from './pretendBackend.ts'
import { openWorkspace } from './signIn.ts'

let invoice: Invoice

test.beforeEach(async ({ page }) => {
  invoice = {
    invoiceId: 'i1',
    clientId: 'c1',
    clientName: 'Bluepeak Interiors',
    work: 'Website design',
    amountPaise: 4500000,
    dueDate: '2099-03-01',
    status: 'UNPAID',
    paidOn: null,
    nextCheckOn: '2099-03-02',
    version: 1,
  }
  const client: Client = { clientId: 'c1', name: 'Bluepeak Interiors', contactPerson: null, contact: null, tone: null }
  await pretendInvoices(page, [invoice], [client])
  await openWorkspace(page, 'Records')
  await page.getByRole('link', { name: 'Website design' }).click()
  await expect(page.getByLabel('Your message')).toBeVisible()
})

test('marks an invoice as paid, and undoes it', async ({ page }) => {
  const history = page.getByRole('listitem')
  await expect(page.getByRole('status')).toHaveText('Due on 1 Mar 2099')

  await page.getByRole('button', { name: 'Mark as paid' }).click()
  await expect(page.getByRole('dialog', { name: 'Have you received ₹45,000?' })).toBeVisible()
  await page.getByRole('button', { name: 'Yes, mark as paid' }).click()
  await expect(page.getByRole('status')).toHaveText('Paid on 26 Dec 2026')
  await expect(history).toContainText(['Invoice added', 'Marked as paid'])

  await page.getByRole('button', { name: 'Undo payment' }).click()
  await expect(page.getByRole('status')).toHaveText('Due on 1 Mar 2099')
  await expect(history).toContainText(['Invoice added', 'Marked as paid', 'Payment undone'])

  await page.getByRole('link', { name: 'Your records' }).click()
  await expect(page).toHaveURL('/records')
})

test('leaving before the payment is saved still shows it as paid', async ({ page }) => {
  await page.route('**/api/v1/invoices/*', async (route) => {
    await new Promise((done) => setTimeout(done, 500))
    await route.fallback()
  })
  await page.getByRole('button', { name: 'Mark as paid' }).click()
  await page.getByRole('button', { name: 'Yes, mark as paid' }).click()
  await page.getByRole('link', { name: 'Your records' }).click()

  await expect(page.getByRole('listitem')).toContainText('Paid on 26 Dec 2026')
})

test('answering "Not yet" changes nothing', async ({ page }) => {
  await page.getByRole('button', { name: 'Mark as paid' }).click()
  await page.getByRole('button', { name: 'Not yet' }).click()

  await expect(page.getByRole('dialog')).toBeHidden()
  expect(invoice.version).toBe(1)
})

test('shows the latest when the invoice was changed somewhere else', async ({ page }) => {
  Object.assign(invoice, { status: 'PAID', paidOn: '2026-12-20', version: 2 })

  await page.getByRole('button', { name: 'Mark as paid' }).click()
  await page.getByRole('button', { name: 'Yes, mark as paid' }).click()
  await expect(page.getByRole('alert')).toContainText('This invoice was changed somewhere else')
  await page.getByRole('button', { name: 'Show the latest' }).click()

  await expect(page.getByRole('status')).toHaveText('Paid on 20 Dec 2026')
  await expect(page.getByRole('button', { name: 'Undo payment' })).toBeVisible()
  expect(invoice.version).toBe(2)
})

test('keeps the invoice open when saving fails', async ({ page }) => {
  await page.route('**/api/v1/invoices/*', (route) => route.abort())

  await page.getByRole('button', { name: 'Mark as paid' }).click()
  await page.getByRole('button', { name: 'Yes, mark as paid' }).click()

  await expect(page.getByRole('alert')).toContainText("We couldn't save this")
  await expect(page.getByRole('button', { name: 'Mark as paid', exact: true })).toBeEnabled()
})

test('explains an invoice that cannot be found', async ({ page }) => {
  await page.goto('/records/unknown')

  await expect(page.getByRole('heading', { name: "We couldn't find this invoice" })).toBeVisible()
})
