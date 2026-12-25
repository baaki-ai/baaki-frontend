import { useRef, useState } from 'react'

/**
 * Shows a choice right away and saves it in the background. If the user chooses again while one is being saved,
 * the newest choice is sent next, so an older one can't arrive last. A failed save goes back to the last saved one.
 */
export function useAutoSave<T>(initial: T, save: (value: T) => Promise<unknown>) {
  const [value, setValue] = useState(initial)
  const [failed, setFailed] = useState(false)
  const saved = useRef(initial)
  const wanted = useRef(initial)
  const saving = useRef(false)

  async function choose(next: T) {
    wanted.current = next
    setValue(next)
    setFailed(false)
    if (saving.current) return

    saving.current = true
    try {
      while (saved.current !== wanted.current) {
        const sending = wanted.current
        await save(sending)
        saved.current = sending
      }
    } catch {
      wanted.current = saved.current
      setValue(saved.current)
      setFailed(true)
    } finally {
      saving.current = false
    }
  }

  return { value, choose, failed }
}
