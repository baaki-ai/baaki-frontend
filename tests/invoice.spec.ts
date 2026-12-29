import { expect, test, type Page } from '@playwright/test'
import type { Client, Invoice } from '../src/types.ts'
import { daysFromToday } from './dates.ts'
import { pretendInvoices } from './pretendBackend.ts'
import { openWorkspace } from './signIn.ts'

let invoice: Invoice
let backend: Awaited<ReturnType<typeof pretendInvoices>>

test.beforeEach(async ({ page }) => {
  invoice = {
    invoiceId: 'i1',
    clientId: 'c1',
    clientName: 'Bluepeak Interiors',
    work: 'Website design',
    amountPaise: 4500000,
    owedPaise: 4500000,
    dueDate: '2099-03-01',
    status: 'UNPAID',
    paidOn: null,
    nextCheckOn: '2099-03-02',
    version: 1,
  }
  const client: Client = { clientId: 'c1', name: 'Bluepeak Interiors', contactPerson: null, contact: null, tone: null }
  backend = await pretendInvoices(page, [invoice], [client])
  await openWorkspace(page, 'Records')
  await page.getByRole('link', { name: 'Website design' }).click()
  await expect(page.getByLabel('Your message')).toBeVisible()
})

test('a full payment is ready to save, and closes the invoice', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a payment' }).click()
  await expect(page.getByLabel('How much arrived')).toHaveValue('45,000')
  await expect(page.getByLabel('When did it arrive?')).toHaveValue(daysFromToday(0))
  await expect(page.getByText('This closes the invoice.')).toBeVisible()
  await page.getByLabel('When did it arrive?').fill('2026-12-20')
  await page.getByRole('button', { name: 'Save payment' }).click()

  await expect(page.getByText('Paid on 20 Dec 2026')).toBeVisible()
  await expect(payments(page)).toHaveText(['₹45,000 on 20 Dec 2026Undo'])
  await expect(history(page)).toContainText(['Invoice added', 'Paid in full'])
  await expect(page.getByRole('button', { name: 'Add a payment' })).toBeHidden()

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('Due on 1 Mar 2099')).toBeVisible()
  await expect(payments(page)).toHaveCount(0)
  await expect(history(page)).toContainText(['Invoice added', 'Paid in full', 'Payment undone'])
})

test('a part-payment leaves the rest owed', async ({ page }) => {
  await pay(page, '20,000')

  await expect(page.getByText('still owed of ₹45,000')).toBeVisible()
  await expect(page.getByText('₹25,000', { exact: true })).toBeVisible()
  await expect(page.getByText('They paid part of it. Check again on')).toBeVisible()
  await expect(history(page)).toContainText(['Invoice added', 'Part of it was paid'])

  await page.getByRole('button', { name: 'Add a payment' }).click()
  await expect(page.getByLabel('How much arrived')).toHaveValue('25,000')
  await page.getByRole('button', { name: 'Save payment' }).click()

  await expect(payments(page)).toHaveCount(2)
  await expect(history(page)).toContainText(['Invoice added', 'Part of it was paid', 'Paid in full'])
})

test('says what will be left, and explains too much', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a payment' }).click()
  await page.getByLabel('How much arrived').fill('44,999.50')
  await expect(page.getByText('₹0.50 will still be owed.')).toBeVisible()

  await page.getByLabel('How much arrived').fill('45,001')
  await page.getByRole('button', { name: 'Save payment' }).click()

  await expect(page.getByRole('alert')).toHaveText('This must not be more than what is still owed')
  expect(invoice.version).toBe(1)
})

test('a payment is saved once when the answer gets lost', async ({ page }) => {
  backend.loseNextReply()
  await pay(page, '20,000')
  await expect(page.getByRole('alert')).toContainText("It won't be added twice")

  await page.getByRole('button', { name: 'Save payment' }).click()

  await expect(payments(page)).toHaveCount(1)
  expect(invoice.owedPaise).toBe(2500000)
})

test('leaving before the payment is saved still shows it as paid', async ({ page }) => {
  await page.route('**/api/v1/invoices/*/payments', async (route) => {
    await new Promise((done) => setTimeout(done, 500))
    await route.fallback()
  })
  await pay(page, '45,000')
  await page.getByRole('link', { name: 'Your records' }).click()

  await expect(page.getByRole('listitem')).toContainText('Paid on')
})

test('shows the latest when the invoice was paid somewhere else', async ({ page }) => {
  Object.assign(invoice, { status: 'PAID', paidOn: '2026-12-20', owedPaise: 0, version: 2 })

  await pay(page, '45,000')
  await expect(page.getByRole('alert')).toContainText('This invoice was changed somewhere else')
  await page.getByRole('button', { name: 'Show the latest' }).click()

  await expect(page.getByText('Paid on 20 Dec 2026')).toBeVisible()
  expect(invoice.version).toBe(2)
})

test('keeps the payment when undoing it fails', async ({ page }) => {
  await pay(page, '20,000')
  await expect(payments(page)).toHaveCount(1)
  await page.route('**/api/v1/invoices/*/payments/*', (route) => route.abort())

  await page.getByRole('button', { name: 'Undo' }).click()

  await expect(page.getByRole('alert')).toContainText("We couldn't undo this")
  await expect(payments(page)).toHaveCount(1)
})

test('shows what was said, exactly as it was written', async ({ page }) => {
  backend.addEvent(invoice, 'REMINDER_SENT', 'Hi Rohan,\nany news?')
  backend.addEvent(invoice, 'CLIENT_PROMISED', '<b>Paying soon</b>', '2099-01-20')
  await page.reload()

  await expect(history(page)).toContainText([
    'Invoice added',
    'Reminder sent',
    'Client promised to pay by 20 Jan 2099',
  ])
  expect(await history(page).nth(1).getByRole('paragraph').innerText()).toBe('Hi Rohan,\nany news?')
  await expect(history(page).nth(2).getByRole('paragraph')).toHaveText('<b>Paying soon</b>')
  await expect(history(page).nth(0).getByRole('paragraph')).toHaveCount(0)
})

test('a long message can be opened and closed', async ({ page }) => {
  const long = '🙂'.repeat(301)
  backend.addEvent(invoice, 'CLIENT_REPLIED', 'a'.repeat(300))
  backend.addEvent(invoice, 'CLIENT_REPLIED', long)
  await page.reload()
  const words = history(page).last().getByRole('paragraph')
  await expect(words).toHaveText('🙂'.repeat(240) + '…')

  await page.getByRole('button', { name: 'Show all' }).click()
  await expect(words).toHaveText(long)
  await page.getByRole('button', { name: 'Show less' }).click()
  await expect(words).toHaveText('🙂'.repeat(240) + '…')
})

test('explains an invoice that cannot be found', async ({ page }) => {
  await page.goto('/records/unknown')

  await expect(page.getByRole('heading', { name: "We couldn't find this invoice" })).toBeVisible()
})

async function pay(page: Page, amount: string) {
  await page.getByRole('button', { name: 'Add a payment' }).click()
  await page.getByLabel('How much arrived').fill(amount)
  await page.getByRole('button', { name: 'Save payment' }).click()
}

function payments(page: Page) {
  return page.getByRole('list', { name: 'Payments' }).getByRole('listitem')
}

function history(page: Page) {
  return page.locator('.history li')
}
