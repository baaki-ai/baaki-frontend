import { expect, test, type Page } from '@playwright/test'
import type { Client, Invoice } from '../src/types.ts'
import { pretendBackend, pretendInvoices } from './pretendBackend.ts'
import { openWorkspace } from './signIn.ts'

const bluepeak: Client = { clientId: 'c1', name: 'Bluepeak Interiors', contactPerson: null, contact: null, tone: null }
let clients: Client[]
let invoices: Invoice[]
let backend: Awaited<ReturnType<typeof pretendInvoices>>

test.beforeEach(async ({ page }) => {
  clients = [bluepeak]
  invoices = []
  backend = await pretendInvoices(page, invoices, clients)
  await openWorkspace(page, 'Records')
  await page.getByRole('link', { name: 'Add invoice' }).click()
})

test('adds an invoice and a new client', async ({ page }) => {
  await fillIn(page, { client: 'Kettle & Co', amount: '1,150.35' })
  await save(page)

  await expect(page.getByRole('listitem')).toHaveText('Kettle & CoWebsite designDue on 1 Mar 2099₹1,150.35')
  expect(invoices[0].amountPaise).toBe(115035)
  expect(clients).toHaveLength(2)
})

test('uses a client who is already there', async ({ page }) => {
  await fillIn(page, { client: ' bluepeak interiors ' })
  await save(page)

  await expect(page.getByRole('listitem')).toContainText('Bluepeak Interiors')
  expect(clients).toEqual([bluepeak])
})

test('saves once when the reply gets lost and the user tries again', async ({ page }) => {
  backend.loseNextReply()
  await fillIn(page, { client: 'Kettle & Co' })
  await save(page)
  await expect(page.getByRole('alert')).toContainText("We couldn't save this")

  await save(page)

  await expect(page.getByRole('listitem')).toHaveCount(1)
  expect(invoices).toHaveLength(1)
  expect(clients).toHaveLength(2)
})

test('says so when an earlier try was saved with other details', async ({ page }) => {
  backend.loseNextReply()
  await fillIn(page, { amount: '45,000' })
  await save(page)
  await expect(page.getByRole('alert')).toContainText("We couldn't save this")

  await fillIn(page, { amount: '50,000' })
  await save(page)

  await expect(page.getByRole('alert')).toContainText('Your earlier try was saved, with different details')
  expect(invoices.map((invoice) => invoice.amountPaise)).toEqual([4500000])
})

test('cancelling goes back without saving', async ({ page }) => {
  await page.getByRole('link', { name: 'Today' }).click()
  await page.getByRole('link', { name: 'Add invoice' }).click()
  await fillIn(page, {})
  await page.getByRole('button', { name: 'Cancel' }).click()

  await expect(page).toHaveURL('/today')
  expect(invoices).toEqual([])
})

test('cancelling opens Records when the form was the first page', async ({ context }) => {
  const newTab = await context.newPage()
  await pretendBackend(newTab, { setupComplete: true })
  await pretendInvoices(newTab, invoices, clients)
  await newTab.goto('/records/new')
  await newTab.getByRole('button', { name: 'Cancel' }).click()

  await expect(newTab).toHaveURL('/records')
})

for (const amount of ['abc', '12.345', '-5', '45.000,50']) {
  test(`refuses the amount ${amount}`, async ({ page }) => {
    await fillIn(page, { amount })
    await save(page)

    await expect(page.getByLabel('Amount in rupees')).toHaveAccessibleDescription(
      'This must be an amount like 45,000 or 99.50',
    )
    expect(invoices).toEqual([])
  })
}

async function fillIn(page: Page, { client = 'Bluepeak Interiors', amount = '45,000' }) {
  await page.getByLabel('Client').fill(client)
  await page.getByLabel('What was the work?').fill('Website design')
  await page.getByLabel('Amount in rupees').fill(amount)
  await page.getByLabel('Payment due on').fill('2099-03-01')
}

async function save(page: Page) {
  await page.getByRole('button', { name: 'Save invoice' }).click()
}
