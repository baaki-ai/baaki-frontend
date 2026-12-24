type InvoiceRowProps = {
  client: string
  daysLate: number
  amount: number
  nextStep: string
}

export default function InvoiceRow({ client, daysLate, amount, nextStep }: InvoiceRowProps) {
  return (
    <div className="invoice-row">
      <div>
        <strong>{client}</strong>
        <small>{daysLate} days late</small>
        <span className="next-step">{nextStep}</span>
      </div>
      <strong className="amount">₹{amount.toLocaleString('en-IN')}</strong>
    </div>
  )
}
