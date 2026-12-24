import type { User } from 'firebase/auth'

export type Tone = 'gentle' | 'neutral' | 'firm'

export type Account = {
  userId: string
  email: string
  name: string | null
  signOff: string | null
  tone: Tone | null
  setupComplete: boolean
}

export type Setup = { name: string; signOff: string; tone: Tone }

/** The backend refused some fields. Holds its message for each one. */
export class InvalidFields extends Error {
  readonly messages: Partial<Record<keyof Setup, string>>

  constructor(messages: Partial<Record<keyof Setup, string>>) {
    super('Some fields are not valid')
    this.messages = messages
  }
}

/** The first call for a new person also creates their account. */
export async function getAccount(user: User): Promise<Account> {
  return callApi(user, 'GET', '/api/v1/me')
}

export async function saveSetup(user: User, setup: Setup): Promise<Account> {
  return callApi(user, 'PUT', '/api/v1/me', setup)
}

async function callApi(user: User, method: string, path: string, body?: object) {
  const response = await fetch(import.meta.env.VITE_API_URL + path, {
    method,
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  })
  if (response.status === 400) {
    const { errors } = await response.json()
    if (errors) throw new InvalidFields(errors)
  }
  if (!response.ok) {
    throw new Error(`${method} ${path} failed with status ${response.status}`)
  }
  return response.json()
}
