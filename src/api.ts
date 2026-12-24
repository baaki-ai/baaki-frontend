import type { User } from 'firebase/auth'

export type Account = {
  userId: string
  email: string
  name: string | null
  signOff: string | null
  tone: 'gentle' | 'neutral' | 'firm' | null
  setupComplete: boolean
}

/** The first call for a new person also creates their account. */
export async function getAccount(user: User): Promise<Account> {
  const token = await user.getIdToken()
  const response = await fetch(`${import.meta.env.VITE_API_URL}/api/v1/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) {
    throw new Error(`Loading the account failed with status ${response.status}`)
  }
  return response.json()
}
