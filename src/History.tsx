import { useState } from 'react'
import { formatDate, formatTime } from './format'
import type { InvoiceEvent } from './types'

const eventNames: Record<InvoiceEvent['type'], string> = {
  CREATED: 'Invoice added',
  CORRECTED: 'Invoice corrected',
  PART_PAID: 'Part of it was paid',
  PAID: 'Paid in full',
  REOPENED: 'Payment undone',
  REMINDER_SENT: 'Reminder sent',
  CLIENT_PROMISED: 'Client promised to pay',
  CLIENT_REPORTED_PROBLEM: 'Client reported a problem',
  CLIENT_SAYS_PAID: "Client says it's paid",
  CLIENT_REPLIED: 'Client replied',
}

/** A usual reminder fits, so only longer messages are cut. */
const longText = 300
const shownOfLongText = 240

export default function History({ events }: { events: InvoiceEvent[] }) {
  return (
    <ol className="history">
      {events.map((event) => (
        <li key={event.createdAt}>
          <strong>
            {eventNames[event.type]}
            {event.promisedOn && ` by ${formatDate(event.promisedOn)}`}
          </strong>
          <time dateTime={event.createdAt}>{formatTime(event.createdAt)}</time>
          {event.text && <Words text={event.text} />}
        </li>
      ))}
    </ol>
  )
}

function Words({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  // Splits into whole characters, so an emoji is never cut in half
  const characters = [...text]
  if (characters.length <= longText) return <p className="message">{text}</p>

  return (
    <>
      <p className="message">{open ? text : `${characters.slice(0, shownOfLongText).join('').trimEnd()}…`}</p>
      <button type="button" className="text-button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Show less' : 'Show all'}
      </button>
    </>
  )
}
