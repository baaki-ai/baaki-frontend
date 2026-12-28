import type { User } from 'firebase/auth'
import { Link } from 'react-router'
import { getClients } from './api'
import MoneyOwed from './MoneyOwed'
import Owed from './Owed'
import type { ClientSummary } from './types'
import { useLoaded } from './useLoaded'

export default function ClientsPage({ user }: { user: User }) {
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
        <>
          <TotalOwed clients={clients} />
          <ul className="clients">
            {clients.map((client) => (
              <li key={client.clientId}>
                <Link to={`/clients/${client.clientId}`} className="title">
                  <h2>{client.name}</h2>
                  <Owed paise={client.unpaidPaise} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

function TotalOwed({ clients }: { clients: ClientSummary[] }) {
  const owing = clients.filter((client) => client.unpaidPaise > 0)
  if (owing.length === 0) return null
  const totalPaise = owing.reduce((total, client) => total + client.unpaidPaise, 0)
  return <MoneyOwed totalPaise={totalPaise} clientCount={owing.length} />
}
