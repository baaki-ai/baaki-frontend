import type { User } from 'firebase/auth'
import { NavLink, Navigate, Route, Routes } from 'react-router'
import AccountPage from './AccountPage'
import AddInvoicePage from './AddInvoicePage'
import { getAccount } from './api'
import ClientPage from './ClientPage'
import ClientsPage from './ClientsPage'
import InvoicePage from './InvoicePage'
import RecordsPage from './RecordsPage'
import SetupPage from './SetupPage'
import TodayPage from './TodayPage'
import { useLoaded } from './useLoaded'

/** Loads the account, then shows the setup form to new people and the workspace to everyone else. */
export default function Workspace({ user }: { user: User }) {
  const { data: account, setData: setAccount, error, tryAgain } = useLoaded(getAccount, user)

  if (error) {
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
        <Route path="/today" element={<TodayPage user={user} account={account} />} />
        <Route path="/records" element={<RecordsPage user={user} />} />
        <Route path="/records/new" element={<AddInvoicePage user={user} />} />
        <Route path="/records/:invoiceId" element={<InvoicePage user={user} />} />
        <Route path="/clients" element={<ClientsPage user={user} />} />
        <Route path="/clients/:clientId" element={<ClientPage user={user} account={account} />} />
        <Route path="/account" element={<AccountPage user={user} account={account} onSaved={setAccount} />} />
        <Route path="*" element={<Navigate to="/today" replace />} />
      </Routes>
    </>
  )
}
