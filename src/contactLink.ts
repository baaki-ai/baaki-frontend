import { readPhone } from './phone.ts'

type Message = { contact: string; subject: string; text: string }

/** Opens the user's own app with the message filled in. Undefined when the number isn't complete. */
export function contactLink({ contact, subject, text }: Message) {
  if (contact.includes('@')) {
    const address = encodeURIComponent(contact).replace('%40', '@')
    // Email apps expect line breaks as \r\n
    const body = encodeURIComponent(text.replace(/\n/g, '\r\n'))
    return { app: 'email', url: `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${body}` }
  }
  const number = readPhone(contact)?.number.slice(1)
  // WhatsApp guesses the country of an incomplete number, which could open a stranger's chat
  if (number) return { app: 'WhatsApp', url: `https://wa.me/${number}?text=${encodeURIComponent(text)}` }
}
