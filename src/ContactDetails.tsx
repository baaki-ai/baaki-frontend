import type { User } from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { InvalidFields, saveContact } from './api'
import {
  countries,
  countryName,
  describeCountry,
  formatContact,
  homeCountry,
  readPhone,
  withoutCountryCode,
  type CountryCode,
} from './phone'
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
      {client.contact && <p>{formatContact(client.contact)}</p>}
      <div>
        <button type="button" className="button secondary" onClick={() => setEditing(true)}>
          {empty ? 'Add contact' : 'Change contact'}
        </button>
      </div>
    </>
  )
}

function ContactForm({ user, client, onSaved, onCancel }: ContactDetailsProps & { onCancel: () => void }) {
  const saved = client.contact ?? ''
  const savedPhone = readPhone(saved)
  const [contactPerson, setContactPerson] = useState(client.contactPerson ?? '')
  const [kind, setKind] = useState<'phone' | 'email'>(saved.includes('@') ? 'email' : 'phone')
  const [email, setEmail] = useState(saved.includes('@') ? saved : '')
  const [country, setCountry] = useState(savedPhone?.country ?? homeCountry)
  const [phone, setPhone] = useState(savedPhone ? withoutCountryCode(savedPhone) : saved.includes('@') ? '' : saved)
  const [wrong, setWrong] = useState<InvalidFields['messages']>({})
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)

  const wrongContact =
    kind === 'email' ? "isn't a complete email address" : `isn't a complete number for ${countryName(country)}`

  function choose(kind: 'phone' | 'email') {
    setKind(kind)
    setWrong({})
  }

  /** A pasted number with its own country code also picks the country. */
  function changePhone(text: string) {
    const number = text.trim().startsWith('+') ? readPhone(text) : undefined
    if (number?.country) setCountry(number.country)
    setPhone(number?.country ? withoutCountryCode(number) : text)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setWrong({})
    setFailed(false)

    const typed = (kind === 'email' ? email : phone).trim()
    const contact = kind === 'phone' && typed ? readPhone(typed, country)?.number : typed
    if (contact === undefined) return setWrong({ contact: wrongContact })

    setSaving(true)
    try {
      // An empty box clears what was saved
      onSaved(await saveContact(user, client.clientId, contactPerson.trim() || null, contact || null))
    } catch (e) {
      if (e instanceof InvalidFields) setWrong({ ...e.messages, ...(e.messages.contact && { contact: wrongContact }) })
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
      <fieldset>
        <legend>Reach them by</legend>
        <label className="choice">
          <input type="radio" name="kind" checked={kind === 'phone'} onChange={() => choose('phone')} />
          Phone
        </label>
        <label className="choice">
          <input type="radio" name="kind" checked={kind === 'email'} onChange={() => choose('email')} />
          Email
        </label>
      </fieldset>
      {kind === 'email' ? (
        <TextField
          key="email"
          id="email"
          label="Email (optional)"
          value={email}
          error={wrong.contact}
          required={false}
          maxLength={320}
          inputMode="email"
          autoComplete="off"
          onChange={setEmail}
        />
      ) : (
        <div className="phone">
          <div className="field">
            <label htmlFor="country">Country</label>
            <select id="country" value={country} onChange={(event) => setCountry(event.target.value as CountryCode)}>
              {countries.map((country) => (
                <option key={country} value={country}>{describeCountry(country)}</option>
              ))}
            </select>
          </div>
          <TextField
            key="phone"
            id="phone"
            label="Phone number (optional)"
            value={phone}
            error={wrong.contact}
            required={false}
            maxLength={30}
            type="tel"
            autoComplete="off"
            onChange={changePhone}
          />
        </div>
      )}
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
