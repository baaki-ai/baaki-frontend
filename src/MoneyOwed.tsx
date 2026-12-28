import { formatPaise } from './format'

type MoneyOwedProps = { totalPaise: number; clientCount: number; latePaise?: number }

/** All the money the user is waiting for, and how much of it is late. */
export default function MoneyOwed({ totalPaise, clientCount, latePaise = 0 }: MoneyOwedProps) {
  return (
    <div className="money">
      <div>
        <p>Total owed to you</p>
        <p className="total">{formatPaise(totalPaise)}</p>
        <p className="soft">from {clientCount === 1 ? '1 client' : `${clientCount} clients`}</p>
      </div>
      {latePaise > 0 && (
        <div>
          <p>Late payments</p>
          <p className="total late">{formatPaise(latePaise)}</p>
          <p className="soft">already past the due date</p>
        </div>
      )}
    </div>
  )
}
