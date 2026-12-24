import type { Page } from '@playwright/test'

/** Answers the website's API calls inside the browser, so these tests don't need Java or Postgres. */
export async function usePretendBackend(page: Page) {
  let account: Record<string, string | boolean | null> = {
    userId: 'test-user',
    email: 'asha@example.com',
    name: 'Asha',
    signOff: null,
    tone: null,
    setupComplete: false,
  }

  await page.route('**/api/v1/me', async (route) => {
    const request = route.request()
    const headers = { 'Access-Control-Allow-Origin': '*' }

    if (!request.headers()['authorization']?.startsWith('Bearer ')) {
      return route.fulfill({ status: 401, headers })
    }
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
