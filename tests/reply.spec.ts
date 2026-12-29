import { expect, test, type Page } from '@playwright/test'
import { formatDate } from '../src/format.ts'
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
    work: 'Logo',
    amountPaise: 4500000,
    owedPaise: 4500000,
    dueDate: daysFromToday(-12),
    status: 'UNPAID',
    paidOn: null,
    nextCheckOn: daysFromToday(-11),
    version: 1,
  }
  const client: Client = { clientId: 'c1', name: 'Bluepeak Interiors', contactPerson: null, contact: null, tone: null }
  backend = await pretendInvoices(page, [invoice], [client])
  await openWorkspace(page, 'Records')
  await page.getByRole('link', { name: 'Bluepeak Interiors' }).click()
  await page.getByRole('button', { name: 'Add their reply' }).click()
  await page.getByLabel('What did they say?').fill('Will pay soon')
})

test('saves a promise once, after a wrong date and a lost reply', async ({ page }) => {
  await choose(page, 'They promised a date')
  await page.getByLabel('When will they pay?').fill('2062-01-01')
  await save(page)
  await expect(page.getByLabel('When will they pay?')).toHaveAccessibleDescription(
    'This must be from today to a year from now',
  )

  const promisedOn = daysFromToday(5)
  await page.getByLabel('When will they pay?').fill(promisedOn)
  backend.loseNextReply()
  await save(page)
  await expect(page.getByRole('alert')).toContainText("We couldn't save this")
  await save(page)

  await expect(page.getByText(`They promised to pay. Check again on ${formatDate(promisedOn)}.`)).toBeVisible()
  await expect(page.getByText('Reply saved.')).toBeVisible()
  await expect(page.getByRole('listitem')).toContainText(['Invoice added', 'Client promised to pay'])
  expect(backend.saved()).toEqual([{ type: 'PROMISE', body: 'Will pay soon', promisedOn }])
})

test('a reply that says it is paid does not close the invoice', async ({ page }) => {
  await choose(page, "They say it's paid")
  await expect(page.getByText("It stays unpaid until you've checked your bank.")).toBeVisible()
  await save(page)

  await expect(page.getByText('If the money is in your bank, add the payment.')).toBeVisible()
  await expect(page.getByText('12 days late')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add a payment' })).toBeVisible()
})

test('a problem waits for a week', async ({ page }) => {
  await choose(page, "There's a problem")
  await save(page)

  await expect(page.getByText(`They reported a problem. Check again on ${formatDate(daysFromToday(7))}.`)).toBeVisible()
})

test('any other reply leaves a message ready', async ({ page }) => {
  // A date chosen before changing the meaning isn't sent
  await choose(page, 'They promised a date')
  await page.getByLabel('When will they pay?').fill(daysFromToday(5))
  await choose(page, 'Something else')
  await expect(page.getByLabel('When will they pay?')).toBeHidden()
  await save(page)

  await expect(page.getByText('Reply saved.')).toBeVisible()
  await expect(page.getByLabel('Your message')).toBeVisible()
  expect(backend.saved()).toEqual([{ type: 'OTHER', body: 'Will pay soon', promisedOn: null }])
})

test('needs a meaning, and saves nothing when cancelled', async ({ page }) => {
  await save(page)
  await expect(page.getByRole('button', { name: 'Save reply' })).toBeVisible()

  await page.getByRole('button', { name: 'Cancel' }).click()

  await expect(page.getByRole('button', { name: 'Add their reply' })).toBeVisible()
  expect(backend.saved()).toEqual([])
})

test('saves nothing when the invoice was paid somewhere else', async ({ page }) => {
  await choose(page, 'Something else')
  Object.assign(invoice, { status: 'PAID', paidOn: '2026-12-26' })
  await save(page)

  await expect(page.getByRole('alert')).toContainText('marked as paid somewhere else')
  await page.getByRole('button', { name: 'Show the latest' }).click()
  await expect(page.getByText('Paid on 26 Dec 2026')).toBeVisible()
})

async function choose(page: Page, meaning: string) {
  await page.getByText(meaning, { exact: true }).click()
}

async function save(page: Page) {
  await page.getByRole('button', { name: 'Save reply' }).click()
}
