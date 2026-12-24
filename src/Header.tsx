import { signOut, type User } from 'firebase/auth'
import { Link } from 'react-router'
import { auth } from './firebase'
import ThemeToggle from './ThemeToggle'

export default function Header({ user }: { user: User | null | undefined }) {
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
        <>
          <Link className="button outline" to="/today">Today</Link>
          <button type="button" className="button" onClick={() => signOut(auth)}>Sign out</button>
        </>
      )}
    </header>
  )
}
