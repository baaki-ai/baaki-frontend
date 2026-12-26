import type { User } from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { addClient, addInvoice, Conflict, getClients, InvalidFields } from './api'
import { parseRupees } from './format'
import TextField from './TextField'
import type { Client } from './types'
import { useLoaded } from './useLoaded'

export default function AddInvoicePage({ user }: { user: User }) {
  // Only used for suggestions, so the form still works if they can't be loaded
  const { data: clients } = useLoaded(getClients, user)
  const navigate = useNavigate()
  const location = useLocation()
  // Set when the form was opened from a client's page
  const openedFrom: Client | undefined = location.state?.client
  // Every try sends the same key, so the backend saves the invoice once
  const [requestKey] = useState(() => crypto.randomUUID())
  const [form, setForm] = useState({ client: openedFrom?.name ?? '', work: '', amount: '', dueDate: '' })
  const [wrong, setWrong] = useState<InvalidFields['messages']>({})
  const [problem, setProblem] = useState<'failed' | 'savedBefore'>()
  const [saving, setSaving] = useState(false)

  function change(changes: Partial<typeof form>) {
    setForm({ ...form, ...changes })
  }

  /** Goes back to the page the user came from. The key is "default" if the form was the first page opened. */
  function cancel() {
    if (location.key === 'default') navigate('/records')
    else navigate(-1)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setWrong({})
    setProblem(undefined)
    const amountPaise = parseRupees(form.amount)
    if (amountPaise === undefined) {
      setWrong({ amountPaise: 'must be an amount like 45,000 or 99.50' })
      return
    }
    setSaving(true)
    try {
      const clientId =
        openedFrom && simplify(form.client) === simplify(openedFrom.name)
          ? openedFrom.clientId
          : await findOrAddClient(user, form.client)
      await addInvoice(user, requestKey, { clientId, work: form.work, amountPaise, dueDate: form.dueDate })
      navigate(clientId === openedFrom?.clientId ? `/clients/${clientId}` : '/records')
    } catch (e) {
      if (e instanceof InvalidFields) setWrong(e.messages)
      else setProblem(e instanceof Conflict ? 'savedBefore' : 'failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="narrow">
      <h1>Add an invoice</h1>
      <form onSubmit={save}>
        <TextField
          id="client"
          label="Client"
          value={form.client}
          error={wrong.name}
          list="clients"
          autoComplete="off"
          onChange={(client) => change({ client })}
        />
        <datalist id="clients">
          {clients?.map((client) => <option key={client.clientId} value={client.name} />)}
        </datalist>
        <TextField
          id="work"
          label="What was the work?"
          value={form.work}
          error={wrong.work}
          maxLength={200}
          onChange={(work) => change({ work })}
        />
        <TextField
          id="amount"
          label="Amount in rupees"
          value={form.amount}
          error={wrong.amountPaise}
          inputMode="decimal"
          onChange={(amount) => change({ amount })}
        />
        <TextField
          id="dueDate"
          label="Payment due on"
          value={form.dueDate}
          error={wrong.dueDate}
          type="date"
          min="2000-01-01"
          max="2099-12-31"
          onChange={(dueDate) => change({ dueDate })}
        />
        {problem === 'failed' && (
          <p className="error" role="alert">
            We couldn't save this. Check your connection and try again. It won't be added twice.
          </p>
        )}
        {problem === 'savedBefore' && (
          <p className="error" role="alert">
            Your earlier try was saved, with different details. <Link to="/records">Check your records</Link> before
            adding it again.
          </p>
        )}
        <div className="actions">
          <button type="submit" className="button primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save invoice'}
          </button>
          <button type="button" className="button secondary" disabled={saving} onClick={cancel}>Cancel</button>
        </div>
      </form>
    </main>
  )
}

/** Loads the clients again first, because an earlier try may have added this one before failing. */
async function findOrAddClient(user: User, name: string) {
  const clients = await getClients(user)
  const known = clients.find((client) => simplify(client.name) === simplify(name))
  return (known ?? (await addClient(user, name.trim()))).clientId
}

function simplify(name: string) {
  return name.trim().toLowerCase()
}
