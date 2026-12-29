import type { User } from 'firebase/auth'
import { useCallback } from 'react'
import { Link, useParams } from 'react-router'
import { getClients, getInvoices, NotFound, setClientTone } from './api'
import ClientName from './ClientName'
import ContactDetails from './ContactDetails'
import InvoiceLinks from './InvoiceLinks'
import Owed from './Owed'
import { toneNames, tones } from './tones'
import type { Account, Client, ClientSummary } from './types'
import { useAutoSave } from './useAutoSave'
import { useLoaded } from './useLoaded'

type ClientPageProps = { user: User; account: Account }

export default function ClientPage({ user, account }: ClientPageProps) {
  const { clientId } = useParams()
  const load = useCallback((user: User) => loadClient(user, clientId!), [clientId])
  const { data, setData, error, tryAgain } = useLoaded(load, user)

  function showSaved(saved: Client) {
    if (data) setData({ ...data, client: { ...data.client, ...saved } })
  }

  return (
    <main className="page">
      <Link to="/clients" className="back">← Your clients</Link>
      {error instanceof NotFound ? (
        <>
          <h1>We couldn't find this client</h1>
          <p className="soft">Check the address, or open the client from your list.</p>
        </>
      ) : error ? (
        <>
          <p role="alert">We couldn't load this client. Check your connection and try again.</p>
          <button type="button" className="button primary" onClick={tryAgain}>Try again</button>
        </>
      ) : !data ? (
        <p role="status">Loading the client…</p>
      ) : (
        <>
          <ClientName user={user} client={data.client} otherNames={data.otherNames} onSaved={showSaved} />
          <Owed paise={data.client.unpaidPaise} />
          <h2>Contact</h2>
          <ContactDetails
            user={user}
            client={data.client}
            onSaved={showSaved}
          />
          <h2>Tone</h2>
          <ToneChoice user={user} account={account} client={data.client} />
          <div className="title">
            <h2>Invoices</h2>
            <Link to="/records/new" state={{ client: data.client }} className="button primary">Add invoice</Link>
          </div>
          {data.invoices.length === 0 && <p className="soft">No invoices yet.</p>}
          <InvoiceLinks invoices={data.invoices} />
        </>
      )}
    </main>
  )
}

/** The backend has no request for a single client, and both of these lists are small. */
async function loadClient(user: User, clientId: string) {
  const [clients, invoices] = await Promise.all([getClients(user), getInvoices(user)])
  const client = clients.find((client) => client.clientId === clientId)
  if (!client) throw new NotFound()
  return {
    client,
    otherNames: clients.filter((other) => other !== client).map((other) => other.name),
    invoices: invoices.filter((invoice) => invoice.clientId === clientId),
  }
}

function ToneChoice({ user, account, client }: ClientPageProps & { client: ClientSummary }) {
  const { value: tone, choose, failed } = useAutoSave(client.tone, (tone) => setClientTone(user, client.clientId, tone))

  return (
    <>
      <fieldset aria-label="Tone">
        {[null, ...tones].map((choice) => (
          <label key={choice} className="choice">
            <input type="radio" name="tone" checked={tone === choice} onChange={() => choose(choice)} />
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
