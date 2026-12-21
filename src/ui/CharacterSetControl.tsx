import { useState } from 'react'
import { CHARACTER_SETS, toCharacterSet, type CharacterSetPreset } from '../core/characterSet'
import { measureInk } from '../render/measureInk'
import type { ChangeSettings } from './settings'

export function CharacterSetControl({ onChange }: { onChange: ChangeSettings }) {
  const [choice, setChoice] = useState<CharacterSetPreset['id'] | 'custom'>('classic')
  const [text, setText] = useState('')
  const [usable, setUsable] = useState(false)

  const applyCustom = (next: string) => {
    const characters = toCharacterSet(next, measureInk)
    setChoice('custom')
    setText(next)
    setUsable(characters !== null)
    if (characters) onChange({ characters })
  }

  return (
    <fieldset className="character-set">
      <legend>Character Set</legend>
      {CHARACTER_SETS.map(({ id, name, characters }) => (
        <label key={id}>
          <input
            type="radio"
            name="character-set"
            checked={choice === id}
            onChange={() => {
              setChoice(id)
              onChange({ characters })
            }}
          />
          {name}
        </label>
      ))}
      <label>
        <input
          type="radio"
          name="character-set"
          checked={choice === 'custom'}
          onChange={() => applyCustom(text)}
        />
        Custom
      </label>
      <input
        type="text"
        aria-label="Custom characters"
        placeholder="Type any characters"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={text}
        onChange={(event) => applyCustom(event.target.value)}
      />
      <p role="status">
        {choice === 'custom' && !usable && 'Type a visible character to change the picture.'}
      </p>
    </fieldset>
  )
}
