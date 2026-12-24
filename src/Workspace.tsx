import type { User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router'
import AccountPage from './AccountPage'
import { getAccount, type Account } from './api'
import ClientsPage from './ClientsPage'
import RecordsPage from './RecordsPage'
import SetupPage from './SetupPage'
import TodayPage from './TodayPage'

/** Loads the account, then shows the setup form to new people and the workspace to everyone else. */
export default function Workspace({ user }: { user: User }) {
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

  if (!account.setupComplete) {
    return <SetupPage user={user} account={account} onSaved={setAccount} />
  }

  return (
    <>
      <nav className="nav" aria-label="Workspace">
        <NavLink to="/today">Today</NavLink>
        <NavLink to="/records">Records</NavLink>
        <NavLink to="/clients">Clients</NavLink>
        <NavLink to="/account">Account</NavLink>
      </nav>
      <Routes>
        <Route path="/today" element={<TodayPage account={account} />} />
        <Route path="/records" element={<RecordsPage />} />
        <Route path="/clients" element={<ClientsPage />} />
        <Route path="/account" element={<AccountPage user={user} account={account} onSaved={setAccount} />} />
        <Route path="*" element={<Navigate to="/today" replace />} />
      </Routes>
    </>
  )
}
