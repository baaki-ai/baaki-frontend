import { useState } from 'react'
import { describeEvent } from './describeEvent'
import { formatTime } from './format'
import type { InvoiceEvent } from './types'

/** A usual reminder fits, so only longer messages are cut. */
const longText = 300
const shownOfLongText = 240

export default function History({ events }: { events: InvoiceEvent[] }) {
  return (
    <ol className="history">
      {events.map((event) => (
        <li key={event.createdAt}>
          <strong>{describeEvent(event)}</strong>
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
