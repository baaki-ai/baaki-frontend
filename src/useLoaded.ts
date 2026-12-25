import type { User } from 'firebase/auth'
import { useEffect, useState } from 'react'

/** Loads something from the backend when a screen opens. Pass a function that stays the same between renders. */
export function useLoaded<T>(load: (user: User) => Promise<T>, user: User) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState<Error>()
  const [attempt, setAttempt] = useState(1)

  useEffect(() => {
    let left = false
    load(user).then(
      (loaded) => !left && setData(loaded),
      (error: Error) => !left && setError(error),
    )
    return () => {
      left = true
    }
  }, [load, user, attempt])

  function tryAgain() {
    setError(undefined)
    setAttempt(attempt + 1)
  }

  return { data, setData, error, tryAgain }
}
