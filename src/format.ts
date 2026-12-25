const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  trailingZeroDisplay: 'stripIfInteger',
})
const longDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const dayLength = 24 * 60 * 60 * 1000

/** 4500000 becomes ₹45,000. */
export function formatPaise(paise: number) {
  return rupees.format(paise / 100)
}

/** 2027-01-10 becomes 10 Jan 2027. */
export function formatDate(date: string) {
  return longDate.format(new Date(date))
}

/** Counts calendar days from the due date to today. Below zero means it isn't due yet. */
export function daysLate(dueDate: string) {
  const now = new Date()
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((today - Date.parse(dueDate)) / dayLength)
}
