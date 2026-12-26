import { formatPaise } from './format'

export default function Owed({ paise }: { paise: number }) {
  return <p>{paise === 0 ? 'Owes nothing' : <>Owes <strong>{formatPaise(paise)}</strong></>}</p>
}
