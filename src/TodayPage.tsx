import type { Account } from './api'

export default function TodayPage({ account }: { account: Account }) {
  return (
    <main className="narrow">
      <h1>Hello, {account.name}</h1>
      <p>You're signed in as {account.email}.</p>
    </main>
  )
}
