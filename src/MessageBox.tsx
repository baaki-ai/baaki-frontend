import type { User } from 'firebase/auth'
import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { getClients, getDrafts, NotFound } from './api'
import { contactLink } from './contactLink'
import { formatDate } from './format'
import type { OpenedMessage } from './openedMessage'
import { formatContact } from './phone'
import ToneField from './ToneField'
import type { Client, Drafts, Invoice, Tone } from './types'
import { useLoaded } from './useLoaded'

type MessageBoxProps = {
  user: User
  invoice: Invoice
  waiting: boolean
  onOpened: (message: OpenedMessage) => void
  onReload: () => void
}

export default function MessageBox({ user, invoice, waiting, onOpened, onReload }: MessageBoxProps) {
  const { invoiceId, clientId } = invoice
  const load = useCallback((user: User) => loadMessage(user, invoiceId, clientId), [invoiceId, clientId])
  const { data, error, tryAgain } = useLoaded(load, user)
  const [writing, setWriting] = useState(!waiting)

  function reload() {
    tryAgain()
    // The invoice may have been paid somewhere else, and then there is nothing to send
    onReload()
  }

  return (
    <>
      <h2>Message {invoice.clientName}</h2>
      {!writing ? (
        <>
          <p>You've sent a reminder. Check again on {formatDate(invoice.nextCheckOn)}.</p>
          <div>
            <button type="button" className="button secondary" onClick={() => setWriting(true)}>
              Write another message
            </button>
          </div>
        </>
      ) : error ? (
        <>
          <p className="error" role="alert">We couldn't prepare a message. Check your connection and try again.</p>
          <div><button type="button" className="button secondary" onClick={reload}>Try again</button></div>
        </>
      ) : !data ? (
        <p className="soft">Preparing a message…</p>
      ) : (
        <MessageForm invoice={invoice} drafts={data.drafts} client={data.client} onOpened={onOpened} />
      )}
    </>
  )
}

async function loadMessage(user: User, invoiceId: string, clientId: string) {
  const [drafts, clients] = await Promise.all([getDrafts(user, invoiceId), getClients(user)])
  const client = clients.find((client) => client.clientId === clientId)
  if (!client) throw new NotFound()
  return { drafts, client }
}

type MessageFormProps = {
  invoice: Invoice
  drafts: Drafts
  client: Client
  onOpened: (message: OpenedMessage) => void
}

function MessageForm({ invoice, drafts, client, onOpened }: MessageFormProps) {
  const [tone, setTone] = useState(drafts.tone)
  // Each tone keeps its own changes, so looking at another one loses nothing
  const [edited, setEdited] = useState<Partial<Record<Tone, string>>>({})
  // Every try to save the same message sends the same key, so the backend saves it once
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID())
  const [copyFailed, setCopyFailed] = useState(false)

  const text = edited[tone] ?? drafts.messages[tone]
  // Before the due date there is only one message, whatever the tone
  const hasTones = drafts.messages.gentle !== drafts.messages.firm
  const link = client.contact && contactLink({ contact: client.contact, subject: `Invoice for ${invoice.work}`, text })

  function opened(copied: boolean) {
    onOpened({ requestKey, invoiceId: invoice.invoiceId, clientName: client.name, tone, body: text, copied })
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopyFailed(false)
      opened(true)
    } catch {
      setCopyFailed(true)
    }
  }

  function chooseTone(tone: Tone) {
    setTone(tone)
    setRequestKey(crypto.randomUUID())
  }

  function edit(text: string) {
    setEdited({ ...edited, [tone]: text })
    setRequestKey(crypto.randomUUID())
  }

  return (
    <>
      {hasTones && <ToneField label="Tone" value={tone} onChange={chooseTone} />}
      <div className="field">
        <label htmlFor="message">Your message</label>
        <textarea id="message" rows={7} maxLength={2000} value={text} onChange={(event) => edit(event.target.value)} />
      </div>
      {!text.trim() ? (
        <p className="soft">Write a message to send it.</p>
      ) : (
        <div className="actions">
          {link && (
            <a
              className="button primary"
              href={link.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => opened(false)}
            >
              Open {link.app}
            </a>
          )}
          <button type="button" className="button secondary" onClick={copy}>Copy message</button>
        </div>
      )}
      {copyFailed && (
        <p className="error" role="alert">We couldn't copy it. Select the message and copy it yourself.</p>
      )}
      {link ? (
        <p className="soft">This opens a message to {formatContact(client.contact!)}. Nothing is sent until you press send there.</p>
      ) : (
        <p className="soft">
          {client.contact
            ? `We can't open WhatsApp, because ${client.contact} isn't a complete phone number. `
            : 'Add a phone number or email to open WhatsApp or your email app from here. '}
          <Link to={`/clients/${client.clientId}`}>{client.contact ? 'Change contact' : 'Add contact'}</Link>
        </p>
      )}
    </>
  )
}
