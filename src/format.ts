const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  trailingZeroDisplay: 'stripIfInteger',
})
const longDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const shortTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
const dayLength = 24 * 60 * 60 * 1000

/** 4500000 becomes ₹45,000. */
export function formatPaise(paise: number) {
  return rupees.format(paise / 100)
}

/** 2027-01-10 becomes 10 Jan 2027. */
export function formatDate(date: string) {
  return longDate.format(new Date(date))
}

/** Shows a moment in the user's own time zone. */
export function formatTime(time: string) {
  return shortTime.format(new Date(time))
}

/** Counts calendar days from the due date to today. Below zero means it isn't due yet. */
export function daysLate(dueDate: string) {
  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((today - Date.parse(dueDate)) / dayLength)
}

/** Reads "45,000" or "99.50" as paise. Joins the digits instead of multiplying, because 19.99 * 100 isn't 1999. */
export function parseRupees(text: string) {
  const match = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(text.replace(/[₹,\s]/g, ''))
  if (!match) return undefined
  const [, rupees, paise = ''] = match
  return Number(rupees + paise.padEnd(2, '0'))
}
