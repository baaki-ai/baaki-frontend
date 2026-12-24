import type { User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { getAccount, type Account } from './api'

export default function TodayPage({ user }: { user: User }) {
  const [account, setAccount] = useState<Account>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(1)

  useEffect(() => {
    let left = false
    getAccount(user).then(
      (loaded) => !left && setAccount(loaded),
      () => !left && setFailed(true),
    )
    return () => {
      left = true
    }
  }, [user, attempt])

  function tryAgain() {
    setFailed(false)
    setAttempt(attempt + 1)
  }

  if (failed) {
    return (
      <main className="narrow">
        <h1>We couldn't open your workspace</h1>
        <p role="alert">Your data is safe. Check your connection and try again.</p>
        <button type="button" className="button primary" onClick={tryAgain}>Try again</button>
      </main>
    )
  }

  if (!account) {
    return <main className="narrow"><p role="status">Opening your workspace…</p></main>
  }

  return (
    <main className="narrow">
      <h1>Hello, {account.name ?? account.email}</h1>
      <p>You're signed in as {account.email}.</p>
      {!account.setupComplete && <p className="soft">Your setup isn't finished yet.</p>}
    </main>
  )
}
