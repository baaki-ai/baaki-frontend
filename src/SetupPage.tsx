import type { User } from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { InvalidFields, saveSetup, type Account, type Setup, type Tone } from './api'

const sampleMessages: Record<Tone, string> = {
  gentle: "Hi Rohan, hope you're well! Just checking that my invoice for the website design reached you.",
  neutral: 'Hi Rohan, my invoice for the website design was due last week. When can I expect the payment?',
  firm: 'Hi Rohan, my invoice for the website design is still unpaid. Please pay it by Friday, or tell me what is holding it up.',
}
const tones: Tone[] = ['gentle', 'neutral', 'firm']

type SetupPageProps = {
  user: User
  account: Account
  onSaved: (account: Account) => void
}

export default function SetupPage({ user, account, onSaved }: SetupPageProps) {
  const [setup, setSetup] = useState<Setup>({
    name: account.name ?? '',
    signOff: account.signOff ?? account.name ?? '',
    tone: account.tone ?? 'gentle',
  })
  const [wrong, setWrong] = useState<InvalidFields['messages']>({})
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    setWrong({})
    setFailed(false)
    setSaving(true)
    try {
      onSaved(await saveSetup(user, setup))
    } catch (e) {
      if (e instanceof InvalidFields) setWrong(e.messages)
      else setFailed(true)
      setSaving(false)
    }
  }

  return (
    <main className="narrow">
      <h1>Set up your workspace</h1>
      <p>This helps Baaki write messages that sound like you.</p>
      <form onSubmit={save}>
        <TextField
          id="name"
          label="Your name"
          value={setup.name}
          error={wrong.name}
          onChange={(name) => setSetup({ ...setup, name })}
        />
        <TextField
          id="signOff"
          label="How your messages end"
          value={setup.signOff}
          error={wrong.signOff}
          onChange={(signOff) => setSetup({ ...setup, signOff })}
        />
        <fieldset>
          <legend>Your usual tone</legend>
          {tones.map((tone) => (
            <label key={tone} className="choice">
              <input
                type="radio"
                name="tone"
                checked={setup.tone === tone}
                onChange={() => setSetup({ ...setup, tone })}
              />
              {tone[0].toUpperCase() + tone.slice(1)}
            </label>
          ))}
        </fieldset>
        <div>
          <p className="soft">A message would look like this:</p>
          <p className="message">{sampleMessages[setup.tone] + '\n\n' + setup.signOff}</p>
        </div>
        {failed && <p className="error" role="alert">We couldn't save this. Check your connection and try again.</p>}
        <button type="submit" className="button primary" disabled={saving}>
          {saving ? 'Saving…' : 'Open my workspace'}
        </button>
      </form>
    </main>
  )
}

type TextFieldProps = {
  id: string
  label: string
  value: string
  error?: string
  onChange: (value: string) => void
}

function TextField({ id, label, value, error, onChange }: TextFieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={value}
        required
        maxLength={100}
        aria-invalid={!!error}
        aria-describedby={error && `${id}-error`}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && <p className="error" id={`${id}-error`} role="alert">This {error}</p>}
    </div>
  )
}
