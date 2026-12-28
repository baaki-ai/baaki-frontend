import type { User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { forgetOpened, readOpened, rememberOpened, type OpenedMessage } from './openedMessage'

export function useOpenedMessage(user: User) {
  const [opened, setOpened] = useState(() => readOpened(user.uid))

  useEffect(() => {
    // Another tab may have opened a message, or answered the question, since this one was last seen
    const check = () => document.visibilityState === 'visible' && setOpened(readOpened(user.uid))
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [user])

  function open(message: OpenedMessage) {
    rememberOpened(user.uid, message)
    setOpened(message)
  }

  function close() {
    forgetOpened()
    setOpened(undefined)
  }

  return { opened, open, close }
}
