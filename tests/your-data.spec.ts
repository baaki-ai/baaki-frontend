import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { daysFromToday } from './dates.ts'
import { openWorkspace } from './signIn.ts'

let workspace: Awaited<ReturnType<typeof openWorkspace>>

test.beforeEach(async ({ page }) => {
  workspace = await openWorkspace(page, 'Account')
})

test('downloads everything in one file', async ({ page }) => {
  const started = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download my data' }).click()
  const file = await started

  expect(file.suggestedFilename()).toBe(`baaki-${daysFromToday(0)}.json`)
  expect(JSON.parse(await readFile(await file.path(), 'utf8'))).toMatchObject({ account: { name: 'Asha' }, invoices: [] })
  await expect(page.getByText('Your file is ready')).toBeVisible()
})

test('explains a download that fails', async ({ page }) => {
  await page.route('**/api/v1/me/export', (route) => route.abort())
  await page.getByRole('button', { name: 'Download my data' }).click()

  await expect(page.getByRole('alert')).toContainText("We couldn't prepare your file")
})

test('deletes the account only after typing DELETE and choosing the account again', async ({ page }) => {
  await page.getByRole('button', { name: 'Delete my account' }).click()
  await expect(deleteForGood(page)).toBeDisabled()
  await page.getByLabel('Type DELETE').fill('DELET')
  await expect(deleteForGood(page)).toBeDisabled()
  await page.getByLabel('Type DELETE').fill('delete')
  await deleteForGoodAs(page, workspace.email)

  await expect(page.getByRole('heading', { name: 'Your account is deleted' })).toBeVisible()
  expect(workspace.isDeleted()).toBe(true)
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible()
  await page.goto('/account')
  await expect(page).toHaveURL('/sign-in')
})

test('keeps everything when the user changes their mind', async ({ page }) => {
  await page.getByRole('button', { name: 'Delete my account' }).click()
  await page.getByLabel('Type DELETE').fill('DELETE')
  const popup = page.waitForEvent('popup')
  await deleteForGood(page).click()
  await (await popup).close()
  await expect(deleteForGood(page)).toBeEnabled({ timeout: 15_000 })
  await page.getByRole('button', { name: 'Keep my account' }).click()

  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Your account' })).toBeVisible()
  expect(workspace.isDeleted()).toBe(false)

  await page.getByRole('button', { name: 'Delete my account' }).click()
  await expect(page.getByLabel('Type DELETE')).toHaveValue('')
})

test('refuses a different Google account', async ({ page }) => {
  await page.getByRole('button', { name: 'Delete my account' }).click()
  await page.getByLabel('Type DELETE').fill('DELETE')
  await deleteForGoodAs(page, 'new')

  await expect(page.getByRole('alert')).toContainText("That's a different Google account")
  expect(workspace.isDeleted()).toBe(false)
})

test('keeps the sign-in when the data could not be deleted, and can try again', async ({ page }) => {
  await page.route('**/api/v1/me', (route) => route.abort(), { times: 1 })
  await page.getByRole('button', { name: 'Delete my account' }).click()
  await page.getByLabel('Type DELETE').fill('DELETE')
  await deleteForGoodAs(page, workspace.email)
  await expect(page.getByRole('alert')).toContainText("We couldn't delete your account")
  expect(workspace.isDeleted()).toBe(false)

  await deleteForGoodAs(page, workspace.email)

  await expect(page.getByRole('heading', { name: 'Your account is deleted' })).toBeVisible()
  expect(workspace.isDeleted()).toBe(true)
})

test('says when only the sign-in is left, and can finish', async ({ page }) => {
  await page.route('**/accounts:delete*', (route) => route.abort(), { times: 1 })
  await page.getByRole('button', { name: 'Delete my account' }).click()
  await page.getByLabel('Type DELETE').fill('DELETE')
  await deleteForGoodAs(page, workspace.email)
  await expect(page.getByRole('alert')).toContainText('Your data is deleted, but your sign-in is not')

  await deleteForGoodAs(page, workspace.email)

  await expect(page.getByRole('heading', { name: 'Your account is deleted' })).toBeVisible()
})

/** Chooses an account in the pretend Google window. 'new' makes one up. */
async function deleteForGoodAs(page: Page, email: string) {
  const popup = page.waitForEvent('popup')
  await deleteForGood(page).click()
  const google = await popup
  await google.waitForLoadState('networkidle')
  if (email !== 'new') return google.getByText(email).click()
  await google.getByRole('button', { name: 'Add new account' }).click()
  await google.locator('#email-input').fill(`${crypto.randomUUID()}@example.com`)
  await google.getByRole('button', { name: 'Sign in with Google.com' }).click()
}

function deleteForGood(page: Page) {
  return page.getByRole('button', { name: 'Delete for good' })
}
