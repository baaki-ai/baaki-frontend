import { useRef } from 'react'

/** Gives every try to save the same details the same key, so the backend saves them only once. */
export function useRequestKey() {
  const attempt = useRef({ key: '', details: '' })

  return (request: object) => {
    const details = JSON.stringify(request)
    if (attempt.current.details !== details) attempt.current = { key: crypto.randomUUID(), details }
    return attempt.current.key
  }
}
