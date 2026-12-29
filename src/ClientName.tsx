import type { User } from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { InvalidFields, renameClient } from './api'
import { sameName } from './sameName'
import TextField from './TextField'
import type { Client } from './types'

type ClientNameProps = {
  user: User
  client: Client
  /** The names of all the other clients. */
  otherNames: string[]
  onSaved: (client: Client) => void
}

export default function ClientName({ user, client, otherNames, onSaved }: ClientNameProps) {
  const [editing, setEditing] = useState(false)

  if (editing) {
    return (
      <NameForm
        user={user}
        client={client}
        otherNames={otherNames}
        onSaved={(saved) => {
          onSaved(saved)
          setEditing(false)
        }}
        onCancel={() => setEditing(false)}
      />
    )
  }

  return (
    <div className="title">
      <h1>{client.name}</h1>
      <button type="button" className="button secondary" onClick={() => setEditing(true)}>Edit name</button>
    </div>
  )
}

function NameForm({ user, client, otherNames, onSaved, onCancel }: ClientNameProps & { onCancel: () => void }) {
  const [name, setName] = useState(client.name)
  const [wrong, setWrong] = useState<InvalidFields['messages']>({})
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)

  const taken = otherNames.some((other) => sameName(other, name))

  async function save(event: FormEvent) {
    event.preventDefault()
    setWrong({})
    setFailed(false)
    setSaving(true)
    try {
      onSaved(await renameClient(user, client.clientId, name.trim()))
    } catch (e) {
      if (e instanceof InvalidFields) setWrong(e.messages)
      else setFailed(true)
      setSaving(false)
    }
  }

  return (
    <>
      <h1>Edit name</h1>
      <form onSubmit={save}>
        <TextField
          id="clientName"
          label="Client's name"
          value={name}
          error={wrong.name}
          autoComplete="off"
          onChange={setName}
        />
        {taken && (
          <p className="soft">You already have a client with this name. They stay separate, with their own invoices.</p>
        )}
        {failed && <p className="error" role="alert">We couldn't save this. Check your connection and try again.</p>}
        <div className="actions">
          <button type="submit" className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save name'}</button>
          <button type="button" className="button secondary" disabled={saving} onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </>
  )
}
