import type { User } from 'firebase/auth'
import { Link } from 'react-router'
import { getClients, setClientTone } from './api'
import { formatPaise } from './format'
import { toneNames, tones } from './tones'
import type { Account, ClientSummary } from './types'
import { useAutoSave } from './useAutoSave'
import { useLoaded } from './useLoaded'

type ClientsPageProps = { user: User; account: Account }

export default function ClientsPage({ user, account }: ClientsPageProps) {
  const { data: clients, error, tryAgain } = useLoaded(getClients, user)

  return (
    <main className="page">
      <h1>Your clients</h1>
      {error ? (
        <>
          <p role="alert">We couldn't load your clients. Check your connection and try again.</p>
          <button type="button" className="button primary" onClick={tryAgain}>Try again</button>
        </>
      ) : !clients ? (
        <p role="status">Loading your clients…</p>
      ) : clients.length === 0 ? (
        <>
          <p className="soft">No clients yet. They appear here when you add an invoice.</p>
          <div><Link to="/records/new" className="button primary">Add invoice</Link></div>
        </>
      ) : (
        <ul className="clients">
          {clients.map((client) => (
            <li key={client.clientId}>
              <ClientCard user={user} account={account} client={client} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

function ClientCard({ user, account, client }: ClientsPageProps & { client: ClientSummary }) {
  const { value: tone, choose, failed } = useAutoSave(client.tone, (tone) => setClientTone(user, client.clientId, tone))

  return (
    <>
      <div className="title">
        <h2>{client.name}</h2>
        <p>{client.unpaidPaise === 0 ? 'Owes nothing' : <>Owes <strong>{formatPaise(client.unpaidPaise)}</strong></>}</p>
      </div>
      <fieldset aria-label={`Tone for ${client.name}`}>
        <legend>Tone</legend>
        {[null, ...tones].map((choice) => (
          <label key={choice} className="choice">
            <input
              type="radio"
              name={`tone-${client.clientId}`}
              checked={tone === choice}
              onChange={() => choose(choice)}
            />
            {choice ? toneNames[choice] : `My usual (${account.tone})`}
          </label>
        ))}
      </fieldset>
      {failed && (
        <p className="error" role="alert">We couldn't save the tone. Check your connection and choose again.</p>
      )}
    </>
  )
}
