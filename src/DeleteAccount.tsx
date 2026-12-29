import { deleteUser, GoogleAuthProvider, reauthenticateWithPopup, type User } from 'firebase/auth'
import { useRef, useState, type FormEvent } from 'react'
import { deleteAccount } from './api'
import DownloadData from './DownloadData'
import { googleProblem } from './googleProblem'
import { forgetOpened } from './openedMessage'
import TextField from './TextField'

export default function DeleteAccount({ user }: { user: User }) {
  const question = useRef<HTMLDialogElement>(null)
  const [typed, setTyped] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  function ask() {
    setTyped('')
    setError('')
    question.current?.showModal()
  }

  async function deleteForGood(event: FormEvent) {
    event.preventDefault()
    setError('')
    setDeleting(true)
    const problem = await tryToDelete(user)
    if (problem === undefined) {
      // A full page load also clears what this page still remembers. The router would go to the sign-in page instead
      return location.replace('/account-deleted')
    }
    setError(problem)
    setDeleting(false)
  }

  return (
    <>
      <div>
        <button type="button" className="button danger" onClick={ask}>Delete my account</button>
      </div>
      <dialog
        ref={question}
        aria-labelledby="delete-account"
        onCancel={(event) => deleting && event.preventDefault()}
      >
        <h2 id="delete-account">Delete your account?</h2>
        <p>
          Your clients, invoices, payments, messages and replies are deleted for good. You can't undo this, and we can't
          bring them back.
        </p>
        <p>Want a copy first?</p>
        <DownloadData user={user} />
        <form onSubmit={deleteForGood}>
          <TextField
            id="confirmDelete"
            label="Type DELETE to confirm"
            value={typed}
            disabled={deleting}
            autoComplete="off"
            onChange={setTyped}
          />
          <p className="soft">Google will ask you to choose your account again, so we know it's you.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="actions">
            <button
              type="button"
              className="button secondary"
              disabled={deleting}
              onClick={() => question.current?.close()}
            >
              Keep my account
            </button>
            <button
              type="submit"
              className="button danger"
              disabled={deleting || typed.trim().toUpperCase() !== 'DELETE'}
            >
              {deleting ? 'Deleting…' : 'Delete for good'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}

/** Returns what went wrong, or undefined if everything is deleted. Safe to repeat after a problem. */
async function tryToDelete(user: User) {
  try {
    // Firebase only deletes someone who signed in a moment ago
    await reauthenticateWithPopup(user, new GoogleAuthProvider())
  } catch (e) {
    return googleProblem(e)
  }
  try {
    // First, because our backend can't recognise the user after Firebase deletes them
    await deleteAccount(user)
  } catch {
    return "We couldn't delete your account. Check your connection and try again."
  }
  forgetOpened()
  try {
    await deleteUser(user)
  } catch {
    return 'Your data is deleted, but your sign-in is not. Try again to finish.'
  }
}
