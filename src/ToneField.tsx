import { toneNames, tones } from './tones'
import type { Tone } from './types'

type ToneFieldProps = { label: string; value: Tone; onChange: (tone: Tone) => void }

export default function ToneField({ label, value, onChange }: ToneFieldProps) {
  return (
    <fieldset>
      <legend>{label}</legend>
      {tones.map((tone) => (
        <label key={tone} className="choice">
          <input type="radio" name="tone" checked={value === tone} onChange={() => onChange(tone)} />
          {toneNames[tone]}
        </label>
      ))}
    </fieldset>
  )
}
