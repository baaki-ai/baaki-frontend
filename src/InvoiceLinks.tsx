import { Link } from 'react-router'
import { describeDue, isLate } from './dueDate'
import InvoiceRow from './InvoiceRow'
import type { Invoice } from './types'

type InvoiceLinksProps = {
  invoices: Invoice[]
  /** Leave this out where every invoice is for the same client. */
  showClient?: boolean
  describeNext?: (invoice: Invoice) => string | undefined
}

export default function InvoiceLinks({ invoices, showClient, describeNext }: InvoiceLinksProps) {
  return (
    <ul className="invoices">
      {invoices.map((invoice) => (
        <li key={invoice.invoiceId}>
          <Link to={`/records/${invoice.invoiceId}`}>
            <InvoiceRow
              title={showClient ? invoice.clientName : invoice.work}
              detail={showClient ? invoice.work : undefined}
              due={describeDue(invoice)}
              late={isLate(invoice)}
              amountPaise={invoice.status === 'PAID' ? invoice.amountPaise : invoice.owedPaise}
              fullPaise={invoice.amountPaise}
              note={describeNext?.(invoice)}
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}
