import { formatPaise } from './format'

type InvoiceRowProps = {
  title: string
  detail?: string
  due: string
  late?: boolean
  amountPaise: number
  nextStep?: string
}

export default function InvoiceRow({ title, detail, due, late, amountPaise, nextStep }: InvoiceRowProps) {
  return (
    <div className="invoice-row">
      <div>
        <strong>{title}</strong>
        {detail && <span>{detail}</span>}
        <small className={late ? 'late' : undefined}>{due}</small>
        {nextStep && <span className="next-step">{nextStep}</span>}
      </div>
      <strong className="amount">{formatPaise(amountPaise)}</strong>
    </div>
  )
}
