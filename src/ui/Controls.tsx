import { useState } from 'react'
import type { Settings } from '../core/types'
import type { ChangeSettings } from './settings'

const FIRST_SINGLE_COLOUR = '#7dff9b'

interface Props {
  settings: Settings
  onChange: ChangeSettings
}

export function Controls({ settings, onChange }: Props) {
  /** Kept here so the choice survives a visit to Source Colour. */
  const [singleColour, setSingleColour] = useState(FIRST_SINGLE_COLOUR)
  const { speed, density, colour, background } = settings

  const pickColour = (next: string) => {
    setSingleColour(next)
    onChange({ colour: { mode: 'single', colour: next } })
  }

  return (
    <section className="controls" aria-label="Controls">
      <div className="control">
        <label htmlFor="speed">Speed</label>
        <input
          id="speed"
          type="range"
          min={0.25}
          max={3}
          step={0.25}
          value={speed}
          aria-valuetext={`${speed} times`}
          onChange={(event) => onChange({ speed: event.target.valueAsNumber })}
        />
        <output htmlFor="speed">{speed}×</output>
      </div>
      <div className="control">
        <label htmlFor="density">Density</label>
        <input
          id="density"
          type="range"
          min={20}
          max={200}
          value={density}
          aria-valuetext={`${density} columns`}
          onChange={(event) => onChange({ density: event.target.valueAsNumber })}
        />
        <output htmlFor="density">{density}</output>
      </div>
      <div className="control">
        <label htmlFor="colour-mode">Colour mode</label>
        <select
          id="colour-mode"
          value={colour.mode}
          onChange={(event) =>
            event.target.value === 'single'
              ? pickColour(singleColour)
              : onChange({ colour: { mode: 'source' } })
          }
        >
          <option value="source">Source Colour</option>
          <option value="single">Single Colour</option>
        </select>
      </div>
      {colour.mode === 'single' && (
        <div className="control">
          <label htmlFor="character-colour">Character colour</label>
          <input
            id="character-colour"
            type="color"
            value={colour.colour}
            onChange={(event) => pickColour(event.target.value)}
          />
        </div>
      )}
      <div className="control">
        <label htmlFor="background">Background</label>
        <input
          id="background"
          type="color"
          value={background}
          onChange={(event) => onChange({ background: event.target.value })}
        />
      </div>
    </section>
  )
}
