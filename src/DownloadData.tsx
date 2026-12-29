import type { User } from 'firebase/auth'
import { useState } from 'react'
import { exportData } from './api'
import { today } from './format'

export default function DownloadData({ user }: { user: User }) {
  const [step, setStep] = useState<'ready' | 'loading' | 'done' | 'failed'>('ready')

  async function download() {
    setStep('loading')
    try {
      saveFile(`baaki-${today()}.json`, JSON.stringify(await exportData(user), null, 2))
      setStep('done')
    } catch {
      setStep('failed')
    }
  }

  return (
    <>
      <div>
        <button type="button" className="button secondary" disabled={step === 'loading'} onClick={download}>
          {step === 'loading' ? 'Preparing…' : 'Download my data'}
        </button>
      </div>
      {step === 'done' && <p role="status">Your file is ready. Look in your downloads.</p>}
      {step === 'failed' && (
        <p className="error" role="alert">We couldn't prepare your file. Check your connection and try again.</p>
      )}
    </>
  )
}

/** A plain link can't send the user's token, so the file is made here and then saved. */
function saveFile(name: string, text: string) {
  const address = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = address
  link.download = name
  link.click()
  URL.revokeObjectURL(address)
}
