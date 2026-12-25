import { Link } from 'react-router'
import InvoiceRow from './InvoiceRow'

const questions = [
  {
    question: 'Will Baaki message my clients by itself?',
    answer: 'No. You read every message, change what you like, and send it from your own WhatsApp or email.',
  },
  {
    question: 'Who can see my invoices?',
    answer: 'Only you.',
  },
  {
    question: 'Is it really free?',
    answer: 'Yes, and Baaki never takes a share of your money.',
  },
]

export default function LandingPage() {
  return (
    <main>
      <section className="cloth hero">
        <div>
          <h1>Get paid for work you've already done</h1>
          <p>
            Baaki remembers who owes you, writes the awkward message for you, and tells you what to
            do when they reply.
          </p>
          <Link className="button" to="/sign-up">Create free account</Link>
        </div>
        <div className="ledger">
          <h2>Needs you today</h2>
          <InvoiceRow client="Northline Events" due="62 days late" amountPaise={7200000} nextStep="Choose what to do next" />
          <InvoiceRow client="Kettle & Co Café" due="27 days late" amountPaise={1850000} nextStep="They replied. Your turn" />
          <InvoiceRow client="Bluepeak Interiors" due="12 days late" amountPaise={4500000} nextStep="Message ready to send" />
        </div>
      </section>

      <section className="section">
        <h2>How Baaki helps</h2>
        <div className="columns">
          <div>
            <p className="message">
              Hi Rohan, hope you're well! Just checking that my invoice for the website design reached you.
            </p>
            <h3>It writes the message</h3>
            <p>Polite by default. Change the tone or the words before you send it.</p>
          </div>
          <div>
            <p className="message">“Will pay half now, rest after the fix.”</p>
            <h3>It understands the reply</h3>
            <p>A promise, a problem or “already paid”: you get a clear next step.</p>
          </div>
          <div>
            <p className="message">Invoice, proof of work and messages, all in one place.</p>
            <h3>It prepares you for the worst</h3>
            <p>If a client never pays, your papers are ready for a government claim.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>Questions people ask</h2>
        {questions.map(({ question, answer }) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>

      <section className="cloth closing">
        <h2>Who still owes you?</h2>
        <Link className="button" to="/sign-up">Create free account</Link>
      </section>
    </main>
  )
}
