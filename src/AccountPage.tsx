import type { User } from 'firebase/auth'
import DeleteAccount from './DeleteAccount'
import DownloadData from './DownloadData'
import SetupForm from './SetupForm'
import type { Account } from './types'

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
      <h2>Your data</h2>
      <p className="soft">Everything you saved in Baaki, in one file.</p>
      <DownloadData user={user} />
      <h2>Leave Baaki</h2>
      <DeleteAccount user={user} />
    </main>
  )
}
