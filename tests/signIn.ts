import type { Page } from '@playwright/test'

/** Makes up a new account in the pretend Google window. */
export async function continueWithGoogle(page: Page) {
  const popup = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  const google = await popup

  await google.waitForLoadState('networkidle')
  await google.getByRole('button', { name: 'Add new account' }).click()
  await google.locator('#email-input').fill(`${crypto.randomUUID()}@example.com`)
  await google.getByRole('button', { name: 'Sign in with Google.com' }).click()
}
