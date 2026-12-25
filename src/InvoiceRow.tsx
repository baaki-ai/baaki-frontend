import { formatPaise } from './format'

type InvoiceRowProps = {
  client: string
  work?: string
  due: string
  late?: boolean
  amountPaise: number
  nextStep?: string
}

export default function InvoiceRow({ client, work, due, late, amountPaise, nextStep }: InvoiceRowProps) {
  return (
    <div className="invoice-row">
      <div>
        <strong>{client}</strong>
        {work && <span>{work}</span>}
        <small className={late ? 'late' : undefined}>{due}</small>
        {nextStep && <span className="next-step">{nextStep}</span>}
      </div>
      <strong className="amount">{formatPaise(amountPaise)}</strong>
    </div>
  )
}
