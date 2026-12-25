import type { Page, Route } from '@playwright/test'
import type { Invoice } from '../src/types.ts'

const headers = { 'Access-Control-Allow-Origin': '*' }

/** Answers the website's API calls inside the browser, so these tests don't need Java or Postgres. */
export async function pretendBackend(page: Page, { setupComplete = false } = {}) {
  let account: Record<string, string | boolean | null> = {
    userId: 'test-user',
    email: 'asha@example.com',
    name: 'Asha',
    signOff: setupComplete ? 'Thanks, Asha' : null,
    tone: setupComplete ? 'gentle' : null,
    setupComplete,
  }

  await page.route('**/api/v1/me', async (route) => {
    const request = route.request()

    if (!hasToken(route)) return route.fulfill({ status: 401, headers })
    if (request.method() === 'PUT') {
      const setup = request.postDataJSON()
      if (!setup.name.trim()) {
        return route.fulfill({ status: 400, headers, json: { errors: { name: 'must not be blank' } } })
      }
      account = { ...account, ...setup, setupComplete: true }
    }
    return route.fulfill({ headers, json: account })
  })
}

/** Answers the list of invoices. */
export async function pretendInvoices(page: Page, invoices: Invoice[]) {
  await page.route('**/api/v1/invoices', (route) =>
    route.fulfill(hasToken(route) ? { headers, json: invoices } : { status: 401, headers }),
  )
}

function hasToken(route: Route) {
  return route.request().headers()['authorization']?.startsWith('Bearer ')
}
