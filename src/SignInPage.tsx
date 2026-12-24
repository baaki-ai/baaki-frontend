import { FirebaseError } from 'firebase/app'
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth'
import { useState } from 'react'
import { Link } from 'react-router'
import { auth } from './firebase'

const closedByUser = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

export default function SignInPage({ isNew }: { isNew: boolean }) {
  const [error, setError] = useState('')

  async function continueWithGoogle() {
    setError('')
    try {
      await signInWithPopup(auth, new GoogleAuthProvider())
    } catch (e) {
      const code = e instanceof FirebaseError ? e.code : ''
      if (code === 'auth/popup-blocked') {
        setError('Your browser blocked the Google window. Allow pop-ups for this site and try again.')
      } else if (!closedByUser.includes(code)) {
        setError("We couldn't sign you in. Check your connection and try again.")
      }
    }
  }

  return (
    <main className="narrow">
      <h1>{isNew ? 'Create your account' : 'Welcome back'}</h1>
      <p>{isNew ? 'Your workspace is private and free.' : 'Sign in to open your workspace.'}</p>
      <button type="button" className="button primary" onClick={continueWithGoogle}>
        Continue with Google
      </button>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="soft">Baaki never sees your Google password.</p>
      {isNew ? (
        <p>Already have an account? <Link to="/sign-in">Sign in</Link></p>
      ) : (
        <p>New to Baaki? <Link to="/sign-up">Create an account</Link></p>
      )}
    </main>
  )
}
