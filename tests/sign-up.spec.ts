import { expect, test } from '@playwright/test'
import { pretendBackend } from './pretendBackend.ts'
import { continueWithGoogle } from './signIn.ts'

test.beforeEach(({ page }) => pretendBackend(page))

test('a new person signs up, changes their details and signs out', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Create free account' }).first().click()
  await continueWithGoogle(page)

  await expect(page.getByLabel('Your name')).toHaveValue('Asha')
  await page.getByLabel('How your messages end').fill('Thanks, Asha')
  await page.getByText('Firm', { exact: true }).click()
  await expect(page.locator('.message')).toContainText('Please pay it by Friday')
  await expect(page.locator('.message')).toContainText('Thanks, Asha')
  await page.getByRole('button', { name: 'Open my workspace' }).click()
  await expect(page.getByRole('heading', { name: 'Hello, Asha' })).toBeVisible()

  await page.getByRole('link', { name: 'Account' }).click()
  await page.getByLabel('Your name').fill('Asha Rao')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Saved.')).toBeVisible()
  await page.getByRole('link', { name: 'Today' }).click()
  await expect(page.getByRole('heading', { name: 'Hello, Asha Rao' })).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
})

test("the backend's message appears under the wrong field", async ({ page }) => {
  await page.goto('/sign-up')
  await continueWithGoogle(page)

  await page.getByLabel('Your name').fill('   ')
  await page.getByRole('button', { name: 'Open my workspace' }).click()

  await expect(page.getByLabel('Your name')).toHaveAccessibleDescription('This must not be blank')
})

test('someone signed out is sent to sign in', async ({ page }) => {
  await page.goto('/records')

  await expect(page).toHaveURL('/sign-in')
})
