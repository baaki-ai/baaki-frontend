import { expect, test, type Page } from '@playwright/test'
import { contactLink } from '../src/contactLink.ts'
import type { Client, Invoice } from '../src/types.ts'
import { daysFromToday } from './dates.ts'
import { drafts, pretendInvoices } from './pretendBackend.ts'
import { openWorkspace } from './signIn.ts'

const invoice: Invoice = {
  invoiceId: 'i1',
  clientId: 'c1',
  clientName: 'Bluepeak Interiors',
  work: 'Logo & cards',
  amountPaise: 4500000,
  owedPaise: 4500000,
  dueDate: daysFromToday(-12),
  status: 'UNPAID',
  paidOn: null,
  nextCheckOn: daysFromToday(-11),
  version: 1,
}

test('edits a message and opens it in WhatsApp', async ({ page }) => {
  await openInvoice(page, '98765 43210')
  await expect(page.getByRole('radio', { name: 'Gentle' })).toBeChecked()
  await expect(message(page)).toHaveValue(drafts.messages.gentle)

  await message(page).fill('Hi Rohan,\nis 50% & the rest OK?')

  await expect(page.getByRole('link', { name: 'Open WhatsApp' })).toHaveAttribute(
    'href',
    'https://wa.me/919876543210?text=Hi%20Rohan%2C%0Ais%2050%25%20%26%20the%20rest%20OK%3F',
  )
})

test('keeps the changes made to each tone', async ({ page }) => {
  await openInvoice(page, '98765 43210')
  await message(page).fill('My own words')
  await page.getByText('Firm', { exact: true }).click()
  await expect(message(page)).toHaveValue(drafts.messages.firm)

  await page.getByText('Gentle', { exact: true }).click()

  await expect(message(page)).toHaveValue('My own words')
})

test('opens an email with a subject', async ({ page }) => {
  await openInvoice(page, 'rohan@bluepeak.in')
  await message(page).fill('Hi Rohan,\nany news?')

  await expect(page.getByRole('link', { name: 'Open email' })).toHaveAttribute(
    'href',
    'mailto:rohan@bluepeak.in?subject=Invoice%20for%20Logo%20%26%20cards&body=Hi%20Rohan%2C%0D%0Aany%20news%3F',
  )
})

test('without a contact, copies the message', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await openInvoice(page, null)
  await expect(page.getByRole('link', { name: /^Open/ })).toBeHidden()

  await page.getByRole('button', { name: 'Copy message' }).click()
  await expect(page.getByRole('dialog')).toContainText('The message is copied')
  expect(await page.evaluate('navigator.clipboard.readText()')).toBe(drafts.messages.gentle)

  await page.getByRole('button', { name: 'Not yet' }).click()
  await page.getByRole('link', { name: 'Add contact' }).click()
  await expect(page).toHaveURL('/clients/c1')
})

test('saves a sent message once, even after a lost reply', async ({ page }) => {
  const backend = await openInvoice(page, '98765 43210', { ...invoice })
  await message(page).fill('Any news?')
  await page.getByRole('link', { name: 'Open WhatsApp' }).click()
  backend.loseNextReply()
  await page.getByRole('button', { name: 'Yes, I sent it' }).click()
  await expect(page.getByRole('alert')).toContainText("We couldn't save this")

  // Closing the question and opening it again is still the same message
  await page.getByRole('button', { name: 'Not yet' }).click()
  await page.getByRole('link', { name: 'Open WhatsApp' }).click()
  await page.getByRole('button', { name: 'Yes, I sent it' }).click()

  await expect(page.getByText("If Bluepeak Interiors hasn't paid by 1 Jan 2099")).toBeVisible()
  await expect(page.getByRole('button', { name: 'Write another message' })).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('listitem')).toContainText(['Invoice added', 'Reminder sent'])
  expect(backend.saved()).toEqual([{ tone: 'gentle', body: 'Any news?' }])
})

test('answering "Not yet" saves nothing and keeps the message', async ({ page }) => {
  const backend = await openInvoice(page, '98765 43210', { ...invoice })
  await message(page).fill('Any news?')
  await page.getByRole('link', { name: 'Open WhatsApp' }).click()
  await page.getByRole('button', { name: 'Not yet' }).click()

  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(message(page)).toHaveValue('Any news?')
  expect(backend.saved()).toEqual([])
})

test('saves nothing when the invoice was paid somewhere else', async ({ page }) => {
  const shared = { ...invoice }
  const backend = await openInvoice(page, '98765 43210', shared)
  await page.getByRole('link', { name: 'Open WhatsApp' }).click()
  Object.assign(shared, { status: 'PAID', paidOn: '2026-12-26' })
  await page.getByRole('button', { name: 'Yes, I sent it' }).click()

  await expect(page.getByText('already marked as paid, so the reminder was not saved')).toBeVisible()
  await expect(page.getByText('Paid on 26 Dec 2026')).toBeVisible()
  expect(backend.saved()).toEqual([])
})

test('says so when the invoice was deleted before the answer', async ({ page }) => {
  await openInvoice(page, '98765 43210')
  await page.getByRole('link', { name: 'Open WhatsApp' }).click()
  await page.route('**/api/v1/invoices/**', (route) =>
    route.fulfill({ status: 404, headers: { 'Access-Control-Allow-Origin': '*' }, json: {} }),
  )
  await page.getByRole('button', { name: 'Yes, I sent it' }).click()

  await expect(page.getByText('This invoice was deleted, so the reminder was not saved')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('asks again when the user comes back later', async ({ page }) => {
  const backend = await openInvoice(page, '98765 43210', { ...invoice })
  await message(page).fill('Any news?')
  await page.getByRole('link', { name: 'Open WhatsApp' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()

  // A phone may close Baaki while WhatsApp is open
  await page.goto('/clients')
  await expect(page.getByRole('dialog', { name: 'Did you send this to Bluepeak Interiors?' })).toContainText('Any news?')
  await page.getByRole('button', { name: 'Yes, I sent it' }).click()
  await expect(page.getByText('Reminder saved')).toBeVisible()
  expect(backend.saved()).toEqual([{ tone: 'gentle', body: 'Any news?' }])

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your clients' })).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('an answer in one tab closes the question in the other', async ({ page }) => {
  await openInvoice(page, '98765 43210', { ...invoice })
  await page.getByRole('link', { name: 'Open WhatsApp' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()

  await page.evaluate("localStorage.removeItem('openedMessage'); document.dispatchEvent(new Event('visibilitychange'))")
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('signing out forgets the message', async ({ page }) => {
  await openInvoice(page, '98765 43210', { ...invoice })
  await page.getByRole('link', { name: 'Open WhatsApp' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('dialog')).toBeVisible()
  // The question covers the button, so press it directly
  await page.getByRole('button', { name: 'Sign out', includeHidden: true }).dispatchEvent('click')

  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  expect(await page.evaluate("localStorage.getItem('openedMessage')")).toBeNull()
})

test('explains a phone number that WhatsApp cannot open', async ({ page }) => {
  await openInvoice(page, '98765 4321')

  await expect(page.getByText("98765 4321 isn't a complete phone number")).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open WhatsApp' })).toBeHidden()
  await expect(page.getByRole('link', { name: 'Change contact' })).toBeVisible()
})

test('cannot send an empty message', async ({ page }) => {
  await openInvoice(page, '98765 43210')
  await message(page).fill('  ')

  await expect(page.getByRole('link', { name: 'Open WhatsApp' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Copy message' })).toBeHidden()
})

test('shows that the invoice was paid somewhere else', async ({ page }) => {
  const shared = { ...invoice }
  let paid = false
  await openInvoice(page, '98765 43210', shared, () =>
    page.route('**/drafts', (route) => {
      if (!paid) Object.assign(shared, { status: 'PAID', paidOn: '2026-12-26' })
      paid = true
      return route.fallback()
    }),
  )
  await page.getByRole('button', { name: 'Try again' }).click()

  await expect(page.getByText('Paid on 26 Dec 2026')).toBeVisible()
  await expect(message(page)).toBeHidden()
})

test('only opens WhatsApp when the country is clear', () => {
  const number = (contact: string) => /wa\.me\/(\d+)/.exec(contactLink({ contact, subject: '', text: '' })?.url ?? '')?.[1]

  expect(number('98765 43210')).toBe('919876543210')
  expect(number('098765-43210')).toBe('919876543210')
  expect(number('+91 98765 43210')).toBe('919876543210')
  expect(number('91 98765 43210')).toBe('919876543210')
  expect(number('+44 7400 123456')).toBe('447400123456')
  expect(number('0044 7400 123456')).toBe('447400123456')
  expect(number('98765 432101')).toBeUndefined()
  expect(number('6512 3456')).toBeUndefined()
})

async function openInvoice(page: Page, contact: string | null, saved = invoice, prepare?: () => Promise<unknown>) {
  const client: Client = { clientId: 'c1', name: 'Bluepeak Interiors', contactPerson: 'Rohan', contact, tone: null }
  // The tests never open the real WhatsApp
  await page.context().route('https://wa.me/**', (route) => route.fulfill({ body: 'WhatsApp' }))
  const backend = await pretendInvoices(page, [saved], [client])
  await prepare?.()
  await openWorkspace(page, 'Records')
  await page.getByRole('link', { name: 'Bluepeak Interiors' }).click()
  await expect(page.getByRole('heading', { name: 'Message Bluepeak Interiors' })).toBeVisible()
  return backend
}

function message(page: Page) {
  return page.getByLabel('Your message')
}
