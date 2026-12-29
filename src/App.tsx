import { Navigate, Route, Routes } from 'react-router'
import AccountDeletedPage from './AccountDeletedPage'
import Header from './Header'
import LandingPage from './LandingPage'
import SignInPage from './SignInPage'
import { useUser } from './useUser'
import Workspace from './Workspace'

export default function App() {
  const user = useUser()

  return (
    <>
      <Header user={user} />
      {user === undefined ? null : (
        <Routes>
          <Route path="/" element={user ? <Navigate to="/today" replace /> : <LandingPage />} />
          <Route path="/sign-up" element={user ? <Navigate to="/today" replace /> : <SignInPage isNew />} />
          <Route path="/sign-in" element={user ? <Navigate to="/today" replace /> : <SignInPage isNew={false} />} />
          <Route path="/account-deleted" element={<AccountDeletedPage />} />
          <Route path="*" element={user ? <Workspace user={user} /> : <Navigate to="/sign-in" replace />} />
        </Routes>
      )}
    </>
  )
}
