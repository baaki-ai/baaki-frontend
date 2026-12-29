import { expect, type Page } from '@playwright/test'
import type { Today } from '../src/types.ts'
import { pretendBackend } from './pretendBackend.ts'

/** Makes up a new account in the pretend Google window, and returns its email. */
export async function continueWithGoogle(page: Page) {
  const popup = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  const google = await popup
  const email = `${crypto.randomUUID()}@example.com`

  await google.waitForLoadState('networkidle')
  await google.getByRole('button', { name: 'Add new account' }).click()
  await google.locator('#email-input').fill(email)
  await google.getByRole('button', { name: 'Sign in with Google.com' }).click()
  return email
}

/** Signs in as someone who finished their setup, and opens a page from the menu. */
export async function openWorkspace(page: Page, menuItem: string, today?: Today) {
  const backend = await pretendBackend(page, { setupComplete: true, today })
  await page.goto('/sign-in')
  const email = await continueWithGoogle(page)
  const link = page.getByRole('link', { name: menuItem, exact: true })
  await link.click()
  // Today also lists clients and invoices, so a test could click one there before the next page opens
  await expect(link).toHaveAttribute('aria-current', 'page')
  return { ...backend, email }
}
