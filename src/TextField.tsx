import type { InputHTMLAttributes } from 'react'

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & {
  id: string
  label: string
  value: string
  error?: string
  onChange: (value: string) => void
}

/** A labelled input with the backend's message under it. Any other input setting is passed on. */
export default function TextField({ id, label, error, onChange, ...input }: TextFieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        required
        maxLength={100}
        aria-invalid={!!error}
        aria-describedby={error && `${id}-error`}
        onChange={(event) => onChange(event.target.value)}
        {...input}
      />
      {error && <p className="error" id={`${id}-error`} role="alert">This {error}</p>}
    </div>
  )
}
