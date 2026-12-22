import { CHARACTER_SETS } from '../core/characterSet'
import type { Settings, Source } from '../core/types'

const DEFAULT_SETTINGS: Settings = {
  effect: 'wave',
  speed: 1,
  density: 120,
  characters: CHARACTER_SETS[0].characters,
  colour: { mode: 'source' },
  background: '#0b0b0c',
}

const SMALL_SCREEN = '(max-width: 640px)'
const SMALL_SCREEN_DENSITY = 72

/** On a small screen the usual Density would make characters too small to see. */
export function firstSettings(): Settings {
  if (!window.matchMedia(SMALL_SCREEN).matches) return DEFAULT_SETTINGS
  return { ...DEFAULT_SETTINGS, density: SMALL_SCREEN_DENSITY }
}

export type ChangeSettings = (changes: Partial<Settings>) => void

/** A Moving Source shows its own motion first, and a Still Source needs an Effect to move. */
export function firstEffect(source: Source): Settings['effect'] {
  return source.kind === 'moving' ? 'none' : DEFAULT_SETTINGS.effect
}
