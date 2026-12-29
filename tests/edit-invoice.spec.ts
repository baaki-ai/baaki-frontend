import { expect, test, type Page } from '@playwright/test'
import type { Client, Invoice } from '../src/types.ts'
import { pretendInvoices } from './pretendBackend.ts'
import { openWorkspace } from './signIn.ts'

let invoice: Invoice

test.beforeEach(async ({ page }) => {
  invoice = {
    invoiceId: 'i1',
    clientId: 'c1',
    clientName: 'Bluepeak Interiors',
    work: 'Webiste design',
    amountPaise: 4500050,
    owedPaise: 4500050,
    dueDate: '2099-03-01',
    status: 'UNPAID',
    paidOn: null,
    nextCheckOn: '2099-03-02',
    version: 1,
  }
  const client: Client = { clientId: 'c1', name: 'Bluepeak Interiors', contactPerson: null, contact: null, tone: null }
  await pretendInvoices(page, [invoice], [client])
  await openWorkspace(page, 'Records')
  await page.getByRole('link', { name: 'Webiste design' }).click()
  await expect(page.getByLabel('Your message')).toBeVisible()
})

async function edit(page: Page, work: string, amount: string) {
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByLabel('What was the work?').fill(work)
  await page.getByLabel('Amount in rupees').fill(amount)
  await page.getByRole('button', { name: 'Save changes' }).click()
}

test('corrects an invoice', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await expect(page.getByLabel('What was the work?')).toHaveValue('Webiste design')
  await expect(page.getByLabel('Amount in rupees')).toHaveValue('45,000.50')
  await expect(page.getByLabel('Payment due on')).toHaveValue('2099-03-01')

  await page.getByLabel('What was the work?').fill('Website design')
  await page.getByLabel('Amount in rupees').fill('50,000')
  await page.getByLabel('Payment due on').fill('2099-04-01')
  await page.getByRole('button', { name: 'Save changes' }).click()

  await expect(page.getByRole('heading', { name: 'Website design' })).toBeVisible()
  await expect(page.getByText('Due on 1 Apr 2099')).toBeVisible()
  await expect(page.getByRole('listitem')).toContainText(['Invoice added', 'Invoice corrected'])
  expect(invoice).toMatchObject({ work: 'Website design', amountPaise: 5000000, dueDate: '2099-04-01' })
})

test('Cancel keeps the invoice as it was', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByLabel('What was the work?').fill('Something else')
  await page.getByRole('button', { name: 'Cancel' }).click()

  await expect(page.getByRole('heading', { name: 'Webiste design' })).toBeVisible()
  expect(invoice.version).toBe(1)
})

test('shows what is wrong and keeps what was typed', async ({ page }) => {
  await edit(page, 'Website design', 'lots')
  await expect(page.getByRole('alert')).toHaveText('This must be an amount like 45,000 or 99.50')

  await page.getByLabel('Amount in rupees').fill('50,000')
  await page.getByLabel('What was the work?').fill(' ')
  await page.getByRole('button', { name: 'Save changes' }).click()

  await expect(page.getByRole('alert')).toHaveText('This must not be blank')
  await expect(page.getByLabel('Amount in rupees')).toHaveValue('50,000')
})

test('never overwrites a change made somewhere else', async ({ page }) => {
  Object.assign(invoice, { amountPaise: 6000000, owedPaise: 6000000, version: 2 })

  await edit(page, 'Website design', '50,000')
  await expect(page.getByRole('alert')).toContainText('This invoice was changed somewhere else')
  await expect(page.getByLabel('Amount in rupees')).toHaveValue('50,000')
  await page.getByRole('button', { name: 'Show the latest' }).click()

  await expect(page.getByText('₹60,000', { exact: true })).toBeVisible()
  expect(invoice).toMatchObject({ work: 'Webiste design', amountPaise: 6000000 })
})

test('a correction does not change what the user is waiting for', async ({ page }) => {
  await page.getByRole('button', { name: 'Add their reply' }).click()
  await page.getByLabel('What did they say?').fill('Already paid')
  await page.getByText("They say it's paid", { exact: true }).click()
  await page.getByRole('button', { name: 'Save reply' }).click()
  await expect(page.getByText('If the money is in your bank')).toBeVisible()

  await edit(page, 'Website design', '50,000')

  await expect(page.getByRole('heading', { name: 'Website design' })).toBeVisible()
  await expect(page.getByText('If the money is in your bank')).toBeVisible()
})

test('a paid invoice cannot be edited', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a payment' }).click()
  await page.getByRole('button', { name: 'Save payment' }).click()

  await expect(page.getByText('Payment saved.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit', exact: true })).toBeHidden()
})

test('deletes an invoice only after asking', async ({ page }) => {
  await page.getByRole('button', { name: 'Delete invoice' }).click()
  await expect(page.getByRole('dialog', { name: 'Delete this invoice?' })).toContainText('₹45,000.50 from Bluepeak Interiors')
  await page.getByRole('button', { name: 'Keep it' }).click()
  await expect(page.getByRole('heading', { name: 'Webiste design' })).toBeVisible()

  await page.getByRole('button', { name: 'Delete invoice' }).click()
  await page.getByRole('button', { name: 'Delete for good' }).click()

  await expect(page).toHaveURL('/records')
  await expect(page.getByRole('link', { name: 'Webiste design' })).toBeHidden()
})

test('deleting again after a lost answer still works', async ({ page }) => {
  await page.route('**/api/v1/invoices/i1', (route) => route.abort())
  await page.getByRole('button', { name: 'Delete invoice' }).click()
  await page.getByRole('button', { name: 'Delete for good' }).click()
  await expect(page.getByRole('alert')).toContainText("We couldn't delete this")

  await page.route('**/api/v1/invoices/i1', (route) =>
    route.fulfill({ status: 404, headers: { 'Access-Control-Allow-Origin': '*' }, json: {} }),
  )
  await page.getByRole('button', { name: 'Delete invoice' }).click()
  await page.getByRole('button', { name: 'Delete for good' }).click()

  await expect(page).toHaveURL('/records')
})
