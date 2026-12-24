import { onAuthStateChanged, type User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { auth } from './firebase'

/** The signed-in person, null if signed out, or undefined while Firebase is still checking. */
export function useUser(): User | null | undefined {
  const [user, setUser] = useState<User | null>()

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  return user
}
