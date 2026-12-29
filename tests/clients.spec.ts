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
  owedPaise: 4500000,
  dueDate: '2099-03-01',
  status: 'UNPAID',
  paidOn: null,
  nextCheckOn: '2099-03-02',
  version: 1,
}
const logo: Invoice = { ...website, invoiceId: 'i2', work: 'Logo', amountPaise: 1850000, owedPaise: 1850000 }
const menu: Invoice = {
  ...website,
  invoiceId: 'i3',
  clientId: 'c2',
  work: 'Menu design',
  amountPaise: 900000,
  owedPaise: 900000,
  status: 'PAID',
  paidOn: '2026-12-26',
}
let bluepeak: Client
let clients: Client[]

test.beforeEach(async ({ page }) => {
  bluepeak = { clientId: 'c1', name: 'Bluepeak Interiors', contactPerson: null, contact: null, tone: null }
  const kettle: Client = { clientId: 'c2', name: 'Kettle & Co', contactPerson: null, contact: null, tone: 'firm' }
  clients = [bluepeak, kettle]
  await pretendInvoices(page, [website, logo, menu], clients)
  await openWorkspace(page, 'Clients')
})

test('lists what each client owes', async ({ page }) => {
  await expect(page.getByRole('listitem')).toHaveText(['Bluepeak InteriorsOwes ₹63,500', 'Kettle & CoOwes nothing'])
})

test('shows the total from every client who owes money', async ({ page }) => {
  await pretendInvoices(page, [website, logo, { ...menu, status: 'UNPAID', paidOn: null }], clients)
  await page.reload()

  await expect(page.getByText('Total owed to you')).toBeVisible()
  await expect(page.getByText('₹72,500')).toBeVisible()
  await expect(page.getByText('from 2 clients')).toBeVisible()
})

test('opens a client with only their invoices', async ({ page }) => {
  await openClient(page, 'Kettle & Co')

  await expect(page.getByText('Owes nothing')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Firm' })).toBeChecked()
  await expect(page.getByRole('listitem')).toHaveText(['Menu designPaid on 26 Dec 2026₹9,000'])

  await page.getByRole('link', { name: 'Your clients' }).click()
  await expect(page).toHaveURL('/clients')
})

test('renames a client, and their invoices show the new name', async ({ page }) => {
  await openClient(page, 'Bluepeak Interiors')
  await page.getByRole('button', { name: 'Edit name' }).click()
  await expect(page.getByLabel("Client's name")).toHaveValue('Bluepeak Interiors')
  await page.getByLabel("Client's name").fill('  ')
  await page.getByRole('button', { name: 'Save name' }).click()
  await expect(page.getByRole('alert')).toHaveText('This must not be blank')

  await page.getByLabel("Client's name").fill(' Bluepeak Studio ')
  await page.getByRole('button', { name: 'Save name' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bluepeak Studio')
  await expect(page.getByText('Owes ₹63,500')).toBeVisible()
  expect(bluepeak.name).toBe('Bluepeak Studio')
  await page.getByRole('link', { name: 'Records' }).click()
  await expect(page.getByRole('listitem').first()).toContainText('Bluepeak Studio')
})

test('warns about a name another client has, but allows it', async ({ page }) => {
  await openClient(page, 'Bluepeak Interiors')
  await page.getByRole('button', { name: 'Edit name' }).click()
  await expect(page.getByText('You already have a client with this name')).toBeHidden()

  await page.getByLabel("Client's name").fill('kettle & co')
  await expect(page.getByText('You already have a client with this name')).toBeVisible()
  await page.getByRole('button', { name: 'Save name' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('kettle & co')
})

test('keeps the typed name when saving fails, and Cancel goes back', async ({ page }) => {
  await openClient(page, 'Bluepeak Interiors')
  await page.route('**/api/v1/clients/*/name', (route) => route.abort())
  await page.getByRole('button', { name: 'Edit name' }).click()
  await page.getByLabel("Client's name").fill('Bluepeak Studio')
  await page.getByRole('button', { name: 'Save name' }).click()
  await expect(page.getByRole('alert')).toContainText("We couldn't save this")
  await expect(page.getByLabel("Client's name")).toHaveValue('Bluepeak Studio')

  await page.getByRole('button', { name: 'Cancel' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bluepeak Interiors')
})

test('adds a phone number, then clears the person', async ({ page }) => {
  await openClient(page, 'Bluepeak Interiors')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await page.getByLabel('Contact person').fill(' Rohan ')
  await expect(country(page)).toHaveText('India (+91)')
  await page.getByLabel('Phone number').fill('98765 4321')
  await page.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByLabel('Phone number')).toHaveAccessibleDescription("This isn't a complete number for India")

  await page.getByLabel('Phone number').fill('98765-43210')
  await page.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByText('+91 98765 43210')).toBeVisible()
  expect(bluepeak).toMatchObject({ contactPerson: 'Rohan', contact: '+919876543210' })

  await page.getByRole('button', { name: 'Change contact' }).click()
  await expect(page.getByLabel('Phone number')).toHaveValue('98765 43210')
  await page.getByLabel('Contact person').fill('')
  await page.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByRole('button', { name: 'Change contact' })).toBeVisible()
  expect(bluepeak).toMatchObject({ contactPerson: null, contact: '+919876543210' })
})

test('saves a number from another country', async ({ page }) => {
  await openClient(page, 'Bluepeak Interiors')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await page.getByLabel('Phone number').fill('212 456 7890')
  await page.getByLabel('Country').selectOption('United States (+1)')
  await page.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByText('+1 212 456 7890')).toBeVisible()
  expect(bluepeak.contact).toBe('+12124567890')
})

test('a pasted country code picks the country', async ({ page }) => {
  await openClient(page, 'Bluepeak Interiors')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await page.getByLabel('Phone number').fill('+44 7400 123456')

  await expect(country(page)).toHaveText('United Kingdom (+44)')
  await expect(page.getByLabel('Phone number')).toHaveValue('7400 123456')
})

test('saves an email', async ({ page }) => {
  await openClient(page, 'Bluepeak Interiors')
  await page.getByRole('button', { name: 'Add contact' }).click()
  await page.getByText('Email', { exact: true }).click()
  await page.getByLabel('Email (optional)').fill('rohan@')
  await page.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByLabel('Email (optional)')).toHaveAccessibleDescription("This isn't a complete email address")

  await page.getByLabel('Email (optional)').fill('rohan@bluepeak.in')
  await page.getByRole('button', { name: 'Save contact' }).click()
  await page.getByRole('button', { name: 'Change contact' }).click()

  await expect(page.getByLabel('Email (optional)')).toHaveValue('rohan@bluepeak.in')
})

test('cancelling keeps the old contact', async ({ page }) => {
  bluepeak.contactPerson = 'Rohan'
  await openClient(page, 'Bluepeak Interiors')
  await page.getByRole('button', { name: 'Change contact' }).click()
  await page.getByLabel('Contact person').fill('Meera')
  await page.getByRole('button', { name: 'Cancel' }).click()

  await expect(page.getByText('Rohan')).toBeVisible()
  expect(bluepeak.contactPerson).toBe('Rohan')
})

test('keeps what was typed when saving the contact fails', async ({ page }) => {
  await openClient(page, 'Bluepeak Interiors')
  await page.route('**/api/v1/clients/*/contact', (route) => route.abort())
  await page.getByRole('button', { name: 'Add contact' }).click()
  await page.getByLabel('Contact person').fill('Rohan')
  await page.getByRole('button', { name: 'Save contact' }).click()

  await expect(page.getByRole('alert')).toContainText("We couldn't save this")
  await expect(page.getByLabel('Contact person')).toHaveValue('Rohan')
})

test('adds an invoice for this client, even if another has the same name', async ({ page }) => {
  clients.unshift({ ...bluepeak, clientId: 'c0' })
  await openClient(page, 'Bluepeak Interiors Owes ₹63,500')
  await page.getByRole('link', { name: 'Add invoice' }).click()
  await expect(page.getByLabel('Client')).toHaveValue('Bluepeak Interiors')
  await page.getByLabel('What was the work?').fill('Business cards')
  await page.getByLabel('Amount in rupees').fill('1,000')
  await page.getByLabel('Payment due on').fill('2099-03-01')
  await page.getByRole('button', { name: 'Save invoice' }).click()

  await expect(page).toHaveURL('/clients/c1')
  await expect(page.getByRole('listitem')).toHaveCount(3)
  await expect(page.getByText('Owes ₹64,500')).toBeVisible()
})

test('explains a client that cannot be found', async ({ page }) => {
  await page.goto('/clients/unknown')

  await expect(page.getByRole('heading', { name: "We couldn't find this client" })).toBeVisible()
})

test('saves a tone, and goes back to the usual one', async ({ page }) => {
  await openClient(page, 'Bluepeak Interiors')
  await tone(page, 'Neutral').check({ force: true })
  await expect.poll(() => bluepeak.tone).toBe('neutral')

  await page.reload()
  await expect(tone(page, 'Neutral')).toBeChecked()

  await tone(page, 'My usual (gentle)').check({ force: true })
  await expect.poll(() => bluepeak.tone).toBe(null)
})

test('keeps the last choice when the user changes their mind quickly', async ({ page }) => {
  await openClient(page, 'Bluepeak Interiors')
  let requests = 0
  await page.route('**/api/v1/clients/*', async (route) => {
    // The first request is slow, so it would arrive last if both were sent together
    if (++requests === 1) await new Promise((done) => setTimeout(done, 500))
    await route.fallback()
  })

  await tone(page, 'Neutral').check({ force: true })
  await tone(page, 'Firm').check({ force: true })

  await expect.poll(() => requests).toBe(2)
  await page.waitForTimeout(700)
  expect(requests).toBe(2)
  expect(bluepeak.tone).toBe('firm')
  await expect(tone(page, 'Firm')).toBeChecked()
})

test('goes back to the saved tone when saving fails', async ({ page }) => {
  await openClient(page, 'Bluepeak Interiors')
  await page.route('**/api/v1/clients/*', (route) => route.abort())

  await page.getByRole('group', { name: 'Tone' }).getByText('Firm').click()

  await expect(page.getByRole('alert')).toContainText("We couldn't save the tone")
  await expect(tone(page, 'My usual (gentle)')).toBeChecked()
})

async function openClient(page: Page, name: string) {
  await page.getByRole('link', { name }).click()
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Your clients')
}

/** The country chosen now. */
function country(page: Page) {
  return page.getByLabel('Country').locator('option:checked')
}

function tone(page: Page, name: string) {
  return page.getByRole('radio', { name })
}
