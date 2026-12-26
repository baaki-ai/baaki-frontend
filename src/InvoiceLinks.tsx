import { Link } from 'react-router'
import { describeDue, isLate } from './dueDate'
import InvoiceRow from './InvoiceRow'
import type { Invoice } from './types'

/** Leave out the client's name where every invoice is for the same client. */
export default function InvoiceLinks({ invoices, showClient }: { invoices: Invoice[]; showClient?: boolean }) {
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
              amountPaise={invoice.amountPaise}
            />
          </Link>
        </li>
      ))}
    </ul>
  )
}
