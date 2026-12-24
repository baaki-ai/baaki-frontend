import type { User } from 'firebase/auth'
import type { Account } from './api'
import SetupForm from './SetupForm'

type AccountPageProps = {
  user: User
  account: Account
  onSaved: (account: Account) => void
}

export default function AccountPage({ user, account, onSaved }: AccountPageProps) {
  return (
    <main className="narrow">
      <h1>Your account</h1>
      <p>You're signed in as {account.email}.</p>
      <SetupForm user={user} account={account} buttonText="Save changes" onSaved={onSaved} />
    </main>
  )
}
