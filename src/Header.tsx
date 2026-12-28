import { signOut, type User } from 'firebase/auth'
import { Link } from 'react-router'
import { auth } from './firebase'
import { forgetOpened } from './openedMessage'
import ThemeToggle from './ThemeToggle'

export default function Header({ user }: { user: User | null | undefined }) {
  function leave() {
    // Someone else may use this browser next
    forgetOpened()
    signOut(auth)
  }

  return (
    <header className="cloth header">
      <Link className="logo" to="/">
        <span lang="hi">बाकी</span> Baaki
      </Link>
      <ThemeToggle />
      {user === null && (
        <>
          <Link className="button outline" to="/sign-in">Sign in</Link>
          <Link className="button" to="/sign-up">Sign up</Link>
        </>
      )}
      {user && (
        <button type="button" className="button" onClick={leave}>Sign out</button>
      )}
    </header>
  )
}
