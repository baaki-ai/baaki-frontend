import { FirebaseError } from 'firebase/app'

const closedByUser = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

/** What to tell the user when the Google window didn't work. Nothing if they closed it themselves. */
export function googleProblem(e: unknown) {
  const code = e instanceof FirebaseError ? e.code : ''
  if (closedByUser.includes(code)) return ''
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google window. Allow pop-ups for this site and try again.'
  }
  if (code === 'auth/user-mismatch') return "That's a different Google account. Choose the one you're signed in with."
  return "We couldn't reach Google. Check your connection and try again."
}
