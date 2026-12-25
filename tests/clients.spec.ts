import { expect, test, type Page } from '@playwright/test'
import type { Client, Invoice } from '../src/types.ts'
import { pretendInvoices } from './pretendBackend.ts'
import { openWorkspace } from './signIn.ts'

const website: Invoice = {
  invoiceId: 'i1',
  clientId: 'c1',
  clientName: 'Bluepeak Interiors',
  work: 'Website design',
  amountPaise: 4500000,
  dueDate: '2099-03-01',
  status: 'UNPAID',
  paidOn: null,
  version: 1,
}
const logo: Invoice = { ...website, invoiceId: 'i2', work: 'Logo', amountPaise: 1850000 }
const menu: Invoice = { ...website, invoiceId: 'i3', clientId: 'c2', status: 'PAID', paidOn: '2026-12-26' }
let bluepeak: Client

test.beforeEach(async ({ page }) => {
  bluepeak = { clientId: 'c1', name: 'Bluepeak Interiors', contact: null, tone: null }
  const kettle: Client = { clientId: 'c2', name: 'Kettle & Co', contact: null, tone: 'firm' }
  await pretendInvoices(page, [website, logo, menu], [bluepeak, kettle])
  await openWorkspace(page, 'Clients')
})

test('shows what each client owes, and their tone', async ({ page }) => {
  const clients = page.getByRole('listitem')

  await expect(clients.nth(0)).toContainText('Bluepeak InteriorsOwes ₹63,500')
  await expect(tone(page, 'Bluepeak Interiors', 'My usual (gentle)')).toBeChecked()
  await expect(clients.nth(1)).toContainText('Kettle & CoOwes nothing')
  await expect(tone(page, 'Kettle & Co', 'Firm')).toBeChecked()
})

test('saves a tone for one client, and goes back to the usual one', async ({ page }) => {
  await tone(page, 'Bluepeak Interiors', 'Neutral').check({ force: true })
  await expect.poll(() => bluepeak.tone).toBe('neutral')

  await page.reload()
  await expect(tone(page, 'Bluepeak Interiors', 'Neutral')).toBeChecked()
  await expect(tone(page, 'Kettle & Co', 'Firm')).toBeChecked()

  await tone(page, 'Bluepeak Interiors', 'My usual (gentle)').check({ force: true })
  await expect.poll(() => bluepeak.tone).toBe(null)
})

test('keeps the last choice when the user changes their mind quickly', async ({ page }) => {
  let requests = 0
  await page.route('**/api/v1/clients/*', async (route) => {
    // The first request is slow, so it would arrive last if both were sent together
    if (++requests === 1) await new Promise((done) => setTimeout(done, 500))
    await route.fallback()
  })

  await tone(page, 'Bluepeak Interiors', 'Neutral').check({ force: true })
  await tone(page, 'Bluepeak Interiors', 'Firm').check({ force: true })

  await expect.poll(() => requests).toBe(2)
  await page.waitForTimeout(700)
  expect(requests).toBe(2)
  expect(bluepeak.tone).toBe('firm')
  await expect(tone(page, 'Bluepeak Interiors', 'Firm')).toBeChecked()
})

test('goes back to the saved tone when saving fails', async ({ page }) => {
  await page.route('**/api/v1/clients/*', (route) => route.abort())

  await page.getByRole('group', { name: 'Tone for Bluepeak Interiors' }).getByText('Firm').click()

  await expect(page.getByRole('alert')).toContainText("We couldn't save the tone")
  await expect(tone(page, 'Bluepeak Interiors', 'My usual (gentle)')).toBeChecked()
})

function tone(page: Page, client: string, name: string) {
  return page.getByRole('group', { name: `Tone for ${client}` }).getByRole('radio', { name })
}
