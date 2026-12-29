import type { User } from 'firebase/auth'
import { useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router'
import AccountPage from './AccountPage'
import AddInvoicePage from './AddInvoicePage'
import { getAccount } from './api'
import ClaimPackPage from './ClaimPackPage'
import ClientPage from './ClientPage'
import ClientsPage from './ClientsPage'
import InvoicePage from './InvoicePage'
import RecordsPage from './RecordsPage'
import SentQuestion from './SentQuestion'
import SetupPage from './SetupPage'
import TodayPage from './TodayPage'
import { useLoaded } from './useLoaded'
import { useOpenedMessage } from './useOpenedMessage'

/** Loads the account, then shows the setup form to new people and the workspace to everyone else. */
export default function Workspace({ user }: { user: User }) {
  const { data: account, setData: setAccount, error, tryAgain } = useLoaded(getAccount, user)
  const { opened, open, close } = useOpenedMessage(user)
  const { key: page } = useLocation()
  const [notice, setNotice] = useState<{ page: string; text: string }>()
  // Counting the answers gives the pages a new key, so they load again and show what changed
  const [answers, setAnswers] = useState(0)

  function showAnswer(text: string) {
    close()
    setNotice({ page, text })
    setAnswers(answers + 1)
  }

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
      {notice?.page === page && <p className="notice" role="status">{notice.text}</p>}
      <Routes key={answers}>
        <Route path="/today" element={<TodayPage user={user} account={account} />} />
        <Route path="/records" element={<RecordsPage user={user} />} />
        <Route path="/records/new" element={<AddInvoicePage user={user} />} />
        <Route path="/records/:invoiceId" element={<InvoicePage user={user} onMessageOpened={open} />} />
        <Route path="/records/:invoiceId/claim-pack" element={<ClaimPackPage user={user} account={account} />} />
        <Route path="/clients" element={<ClientsPage user={user} />} />
        <Route path="/clients/:clientId" element={<ClientPage user={user} account={account} />} />
        <Route path="/account" element={<AccountPage user={user} account={account} onSaved={setAccount} />} />
        <Route path="*" element={<Navigate to="/today" replace />} />
      </Routes>
      {opened && (
        <SentQuestion key={opened.requestKey} user={user} message={opened} onAnswered={showAnswer} onNotYet={close} />
      )}
    </>
  )
}
