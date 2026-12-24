import type { User } from 'firebase/auth'
import type { Account } from './api'
import SetupForm from './SetupForm'

type SetupPageProps = {
  user: User
  account: Account
  onSaved: (account: Account) => void
}

export default function SetupPage({ user, account, onSaved }: SetupPageProps) {
  return (
    <main className="narrow">
      <h1>Set up your workspace</h1>
      <p>This helps Baaki write messages that sound like you.</p>
      <SetupForm user={user} account={account} buttonText="Open my workspace" onSaved={onSaved} />
    </main>
  )
}
