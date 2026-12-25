import type { User } from 'firebase/auth'
import { useEffect, useState } from 'react'

/** Loads something from the backend when a screen opens. Pass a function that stays the same between renders. */
export function useLoaded<T>(load: (user: User) => Promise<T>, user: User) {
  const [data, setData] = useState<T>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(1)

  useEffect(() => {
    let left = false
    load(user).then(
      (loaded) => !left && setData(loaded),
      () => !left && setFailed(true),
    )
    return () => {
      left = true
    }
  }, [load, user, attempt])

  function tryAgain() {
    setFailed(false)
    setAttempt(attempt + 1)
  }

  return { data, setData, failed, tryAgain }
}
