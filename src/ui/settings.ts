import { CHARACTER_SETS } from '../core/characterSet'
import type { Settings, Source } from '../core/types'

export const DEFAULT_SETTINGS: Settings = {
  effect: 'wave',
  speed: 1,
  density: 110,
  characters: CHARACTER_SETS[0].characters,
  colour: { mode: 'source' },
  background: '#0b0b0c',
}

export type ChangeSettings = (changes: Partial<Settings>) => void

/** A Moving Source shows its own motion first, and a Still Source needs an Effect to move. */
export function firstEffect(source: Source): Settings['effect'] {
  return source.kind === 'moving' ? 'none' : DEFAULT_SETTINGS.effect
}
