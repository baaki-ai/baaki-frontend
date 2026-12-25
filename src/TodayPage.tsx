import type { Account } from './types'

export default function TodayPage({ account }: { account: Account }) {
  return (
    <main className="page">
      <h1>Hello, {account.name}</h1>
      <h2>Nobody needs a message today</h2>
      <p className="soft">When an invoice is late, it appears here with a message ready for you to check.</p>
    </main>
  )
}
