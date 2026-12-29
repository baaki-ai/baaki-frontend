import { expect, test, type Page } from '@playwright/test'
import type { Client, Invoice } from '../src/types.ts'
import { daysFromToday } from './dates.ts'
import { pretendInvoices } from './pretendBackend.ts'
import { openWorkspace } from './signIn.ts'

let invoice: Invoice
let client: Client
let backend: Awaited<ReturnType<typeof pretendInvoices>>

test.beforeEach(async ({ page }) => {
  invoice = {
    invoiceId: 'i1',
    clientId: 'c1',
    clientName: 'Bluepeak Interiors',
    work: 'Website design',
    amountPaise: 4500000,
    owedPaise: 4500000,
    dueDate: daysFromToday(-62),
    status: 'UNPAID',
    paidOn: null,
    nextCheckOn: daysFromToday(0),
    version: 1,
  }
  client = { clientId: 'c1', name: 'Bluepeak Interiors', contactPerson: 'Rohan', contact: '+919876543210', tone: null }
  backend = await pretendInvoices(page, [invoice], [client])
  await openWorkspace(page, 'Records')
  await page.getByRole('link', { name: 'Website design' }).click()
  await expect(page.getByLabel('Your message')).toBeVisible()
})

test('puts the invoice, payments and every message in one place', async ({ page }) => {
  const long = 'We found a few things. '.repeat(20).trim()
  backend.addEvent(invoice, 'REMINDER_SENT', 'Hi Rohan,\nany news?')
  backend.addEvent(invoice, 'CLIENT_PROMISED', '<b>Paying soon</b>', '2026-12-20')
  backend.addEvent(invoice, 'CORRECTED')
  backend.addEvent(invoice, 'CLIENT_REPORTED_PROBLEM', long)
  await page.getByRole('button', { name: 'Add a payment' }).click()
  await page.getByLabel('How much arrived').fill('20,000')
  await page.getByLabel('When did it arrive?').fill('2026-12-22')
  await page.getByRole('button', { name: 'Save payment' }).click()
  await expect(page.getByText('Payment saved.')).toBeVisible()
  await openPack(page)

  await expect(pack(page)).toContainText('Bluepeak Interiors')
  await expect(pack(page)).toContainText('+91 98765 43210')
  await expect(pack(page)).toContainText('62 days ago')
  await expect(pack(page)).toContainText('Paid so far₹20,000Still owed₹25,000')
  await expect(page.getByRole('list', { name: 'Payments received' })).toHaveText('₹20,000 on 22 Dec 2026')
  const messages = page.getByRole('list', { name: 'Messages' }).getByRole('listitem')
  await expect(messages).toContainText([
    'Reminder sent',
    'Client promised to pay by 20 Dec 2026',
    'Client reported a problem',
  ])
  await expect(messages).toHaveCount(3)
  await expect(messages.nth(1)).toContainText('<b>Paying soon</b>')
  await expect(messages.nth(2)).toContainText(long)
})

test('prints only the pack, in light colours', async ({ page }) => {
  await page.getByRole('button', { name: 'Switch between light and dark mode' }).click()
  await openPack(page)
  await page.evaluate("window.print = () => document.body.setAttribute('data-printed', document.title)")
  await page.getByRole('button', { name: 'Save as PDF' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'Unpaid invoice - Bluepeak Interiors - Website design')

  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ media: 'print', colorScheme })
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  }
  await expect(pack(page)).toBeVisible()
  await expect(page.getByText('You also need')).toBeHidden()
  await expect(page.getByRole('navigation')).toBeHidden()
  await expect(page.getByRole('banner')).toBeHidden()
  await expect(page.getByText('Back to the invoice')).toBeHidden()
})

test("asks for the client's mobile number only when it's missing", async ({ page }) => {
  await openPack(page)
  await expect(page.getByText('You also need')).toBeVisible()
  await expect(page.getByText("Your client's mobile number.")).toBeHidden()

  client.contact = 'rohan@bluepeak.example'
  await page.reload()
  await expect(page.getByText("Your client's mobile number.")).toBeVisible()
  await page.getByRole('link', { name: 'Add it to Bluepeak Interiors' }).click()

  await expect(page).toHaveURL('/clients/c1')
})

test('is only for a late invoice', async ({ page }) => {
  invoice.dueDate = daysFromToday(0)
  await page.reload()
  await expect(page.getByText('Due today')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Prepare a claim pack' })).toBeHidden()

  await page.goto('/records/i1/claim-pack')
  await expect(page.getByText("This invoice isn't late, so there's nothing to claim.")).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save as PDF' })).toBeHidden()
})

test('explains an invoice that cannot be found, and a lost connection', async ({ page }) => {
  await page.goto('/records/unknown/claim-pack')
  await expect(page.getByRole('heading', { name: "We couldn't find this invoice" })).toBeVisible()

  await page.route('**/api/v1/clients', (route) => route.abort())
  await page.goto('/records/i1/claim-pack')
  await expect(page.getByRole('alert')).toContainText("We couldn't load the claim pack")
})

async function openPack(page: Page) {
  await page.getByRole('link', { name: 'Prepare a claim pack' }).click()
  await expect(pack(page)).toBeVisible()
}

/** The part that is printed. */
function pack(page: Page) {
  return page.getByRole('article')
}
