import type { Page } from '@playwright/test'
import { pretendBackend } from './pretendBackend.ts'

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

/** Signs in as someone who finished their setup, and opens a page from the menu. */
export async function openWorkspace(page: Page, menuItem: string) {
  await pretendBackend(page, { setupComplete: true })
  await page.goto('/sign-in')
  await continueWithGoogle(page)
  await page.getByRole('link', { name: menuItem }).click()
}
