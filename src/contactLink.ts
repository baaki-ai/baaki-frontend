type Message = { contact: string; subject: string; text: string }

/** Opens the user's own app with the message filled in. Undefined when a number is incomplete or its country isn't clear. */
export function contactLink({ contact, subject, text }: Message) {
  if (contact.includes('@')) {
    const address = encodeURIComponent(contact).replace('%40', '@')
    // Email apps expect line breaks as \r\n
    const body = encodeURIComponent(text.replace(/\n/g, '\r\n'))
    return { app: 'email', url: `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${body}` }
  }
  const number = internationalNumber(contact)
  if (number) return { app: 'WhatsApp', url: `https://wa.me/${number}?text=${encodeURIComponent(text)}` }
}

/** WhatsApp needs the country code. Guessing it could open a stranger's chat, so only 10-digit numbers count as Indian. */
function internationalNumber(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (phone.startsWith('+')) return digits
  if (digits.startsWith('00')) return digits.slice(2)
  const local = digits.replace(/^0/, '')
  if (local.length === 10) return `91${local}`
  if (digits.length === 12 && digits.startsWith('91')) return digits
}
