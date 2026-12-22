import type { Settings } from '../core/types'

const CHOICES: { effect: Settings['effect']; label: string }[] = [
  { effect: 'none', label: 'None' },
  { effect: 'reveal', label: 'Reveal' },
  { effect: 'wave', label: 'Wave' },
  { effect: 'shimmer', label: 'Shimmer' },
  { effect: 'rain', label: 'Rain' },
]

interface EffectControlProps {
  value: Settings['effect']
  onChange: (effect: Settings['effect']) => void
}

export function EffectControl({ value, onChange }: EffectControlProps) {
  return (
    <fieldset className="options effects">
      <legend>Effect</legend>
      {CHOICES.map(({ effect, label }) => (
        <label key={effect}>
          <input
            type="radio"
            name="effect"
            checked={effect === value}
            onChange={() => onChange(effect)}
          />
          {label}
        </label>
      ))}
    </fieldset>
  )
}
