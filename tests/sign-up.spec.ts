import { expect, test, type Page } from '@playwright/test'
import { usePretendBackend } from './pretendBackend.ts'

test.beforeEach(({ page }) => usePretendBackend(page))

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

/** Makes up a new account in the pretend Google window. */
async function continueWithGoogle(page: Page) {
  const popup = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  const google = await popup

  await google.waitForLoadState('networkidle')
  await google.getByRole('button', { name: 'Add new account' }).click()
  await google.locator('#email-input').fill(`${crypto.randomUUID()}@example.com`)
  await google.getByRole('button', { name: 'Sign in with Google.com' }).click()
}
