import { Navigate, Route, Routes } from 'react-router'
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
          <Route path="/" element={<LandingPage />} />
          <Route path="/sign-up" element={user ? <Navigate to="/today" replace /> : <SignInPage isNew />} />
          <Route path="/sign-in" element={user ? <Navigate to="/today" replace /> : <SignInPage isNew={false} />} />
          <Route path="/today" element={user ? <Workspace user={user} /> : <Navigate to="/sign-in" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </>
  )
}
