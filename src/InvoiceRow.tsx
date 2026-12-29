import { formatPaise } from './format'

type InvoiceRowProps = {
  title: string
  detail?: string
  due: string
  late?: boolean
  amountPaise: number
  /** The whole invoice, when the amount is only what is still owed. */
  fullPaise?: number
  nextStep?: string
  note?: string
}

export default function InvoiceRow({ title, detail, due, late, amountPaise, fullPaise, nextStep, note }: InvoiceRowProps) {
  return (
    <div className="invoice-row">
      <div>
        <strong>{title}</strong>
        {detail && <span>{detail}</span>}
        <small className={late ? 'late' : undefined}>{due}</small>
        {nextStep && <span className="next-step">{nextStep}</span>}
        {note && <small>{note}</small>}
      </div>
      <div className="amount">
        <strong>{formatPaise(amountPaise)}</strong>
        {fullPaise !== undefined && fullPaise > amountPaise && <small>of {formatPaise(fullPaise)}</small>}
      </div>
    </div>
  )
}
