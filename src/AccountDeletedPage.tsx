import { Link } from 'react-router'

export default function AccountDeletedPage() {
  return (
    <main className="narrow">
      <h1>Your account is deleted</h1>
      <p>Everything you saved in Baaki is gone. If you come back, you'll start fresh.</p>
      <p><Link to="/">Go to the home page</Link></p>
    </main>
  )
}
