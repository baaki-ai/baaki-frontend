import type { User } from 'firebase/auth'
import { useState, type FormEvent } from 'react'
import { Conflict, InvalidFields, saveReply } from './api'
import TextField from './TextField'
import type { InvoiceDetails, Reply } from './types'

const meanings: Record<Reply['type'], { name: string; result: string }> = {
  PROMISE: { name: 'They promised a date', result: "Baaki checks the day after, in case it hasn't arrived." },
  PROBLEM: { name: "There's a problem", result: 'Baaki gives you 7 days to sort it out.' },
  SAYS_PAID: { name: "They say it's paid", result: "It stays unpaid until you've checked your bank." },
  OTHER: { name: 'Something else', result: "It stays in Today, because it's your turn to answer." },
}
const types = Object.keys(meanings) as Reply['type'][]

type ReplyBoxProps = {
  user: User
  invoiceId: string
  onSaved: (details: InvoiceDetails) => void
  onReload: () => void
}

export default function ReplyBox({ user, invoiceId, onSaved, onReload }: ReplyBoxProps) {
  const [step, setStep] = useState<'closed' | 'writing' | 'saved' | 'paidElsewhere'>('closed')

  async function save(requestKey: string, reply: Reply) {
    try {
      onSaved(await saveReply(user, requestKey, invoiceId, reply))
      setStep('saved')
    } catch (e) {
      if (!(e instanceof Conflict)) throw e
      setStep('paidElsewhere')
    }
  }

  if (step === 'writing') {
    return (
      <>
        <h2>Their reply</h2>
        <ReplyForm onSave={save} onCancel={() => setStep('closed')} />
      </>
    )
  }

  if (step === 'paidElsewhere') {
    return (
      <>
        <p className="error" role="alert">This invoice was marked as paid somewhere else, so the reply wasn't saved.</p>
        <div><button type="button" className="button primary" onClick={onReload}>Show the latest</button></div>
      </>
    )
  }

  return (
    <>
      {step === 'saved' && <p role="status">Reply saved.</p>}
      <div>
        <button type="button" className="button secondary" onClick={() => setStep('writing')}>Add their reply</button>
      </div>
    </>
  )
}

type ReplyFormProps = {
  /** Rejects when it couldn't be saved. */
  onSave: (requestKey: string, reply: Reply) => Promise<void>
  onCancel: () => void
}

function ReplyForm({ onSave, onCancel }: ReplyFormProps) {
  const [body, setBody] = useState('')
  const [type, setType] = useState<Reply['type']>()
  const [promisedOn, setPromisedOn] = useState('')
  // Every try to save the same reply sends the same key, so the backend saves it once
  const [attempt, setAttempt] = useState({ key: '', reply: '' })
  const [wrong, setWrong] = useState<InvalidFields['messages']>({})
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    const reply: Reply = { type: type!, body, promisedOn: type === 'PROMISE' ? promisedOn : null }
    const same = attempt.reply === JSON.stringify(reply)
    const key = same ? attempt.key : crypto.randomUUID()
    setAttempt({ key, reply: JSON.stringify(reply) })

    setWrong({})
    setFailed(false)
    setSaving(true)
    try {
      await onSave(key, reply)
    } catch (e) {
      if (e instanceof InvalidFields) setWrong(e.messages)
      else setFailed(true)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save}>
      <div className="field">
        <label htmlFor="reply">What did they say?</label>
        <textarea
          id="reply"
          required
          maxLength={2000}
          value={body}
          aria-invalid={!!wrong.body}
          aria-describedby={wrong.body && 'reply-error'}
          onChange={(event) => setBody(event.target.value)}
        />
        {wrong.body && <p className="error" id="reply-error" role="alert">This {wrong.body}</p>}
      </div>
      <fieldset>
        <legend>What does it mean?</legend>
        {types.map((choice) => (
          <label key={choice} className="choice">
            <input type="radio" name="meaning" required checked={type === choice} onChange={() => setType(choice)} />
            {meanings[choice].name}
          </label>
        ))}
      </fieldset>
      {type === 'PROMISE' && (
        <TextField
          id="promisedOn"
          label="When will they pay?"
          type="date"
          value={promisedOn}
          error={wrong.promisedOn}
          onChange={setPromisedOn}
        />
      )}
      {type && <p className="soft">{meanings[type].result}</p>}
      {failed && <p className="error" role="alert">We couldn't save this. Check your connection and try again.</p>}
      <div className="actions">
        <button type="submit" className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save reply'}</button>
        <button type="button" className="button secondary" disabled={saving} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
