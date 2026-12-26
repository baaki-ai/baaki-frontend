import type { User } from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { InvalidFields, saveContact } from './api'
import TextField from './TextField'
import type { Client } from './types'

type ContactDetailsProps = { user: User; client: Client; onSaved: (client: Client) => void }

export default function ContactDetails({ user, client, onSaved }: ContactDetailsProps) {
  const [editing, setEditing] = useState(false)

  if (editing) {
    return (
      <ContactForm
        user={user}
        client={client}
        onSaved={(saved) => {
          onSaved(saved)
          setEditing(false)
        }}
        onCancel={() => setEditing(false)}
      />
    )
  }

  const empty = !client.contactPerson && !client.contact
  return (
    <>
      {empty && <p className="soft">No contact yet.</p>}
      {client.contactPerson && <p>{client.contactPerson}</p>}
      {client.contact && <p>{client.contact}</p>}
      <div>
        <button type="button" className="button secondary" onClick={() => setEditing(true)}>
          {empty ? 'Add contact' : 'Change contact'}
        </button>
      </div>
    </>
  )
}

function ContactForm({ user, client, onSaved, onCancel }: ContactDetailsProps & { onCancel: () => void }) {
  const [contactPerson, setContactPerson] = useState(client.contactPerson ?? '')
  const [contact, setContact] = useState(client.contact ?? '')
  const [wrong, setWrong] = useState<InvalidFields['messages']>({})
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    setWrong({})
    setFailed(false)
    setSaving(true)
    try {
      // An empty box clears what was saved
      onSaved(await saveContact(user, client.clientId, contactPerson.trim() || null, contact.trim() || null))
    } catch (e) {
      if (e instanceof InvalidFields) setWrong(e.messages)
      else setFailed(true)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save}>
      <TextField
        id="contactPerson"
        label="Contact person (optional)"
        value={contactPerson}
        error={wrong.contactPerson}
        required={false}
        autoComplete="off"
        onChange={setContactPerson}
      />
      <TextField
        id="contact"
        label="Phone or email (optional)"
        value={contact}
        error={wrong.contact}
        required={false}
        maxLength={320}
        autoComplete="off"
        onChange={setContact}
      />
      {failed && <p className="error" role="alert">We couldn't save this. Check your connection and try again.</p>}
      <div className="actions">
        <button type="submit" className="button primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save contact'}
        </button>
        <button type="button" className="button secondary" disabled={saving} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
