import { CHARACTER_SETS } from '../core/characterSet'
import type { Settings } from '../core/types'

export const DEFAULT_SETTINGS: Settings = {
  effect: 'wave',
  speed: 1,
  density: 110,
  characters: CHARACTER_SETS[0].characters,
  colour: { mode: 'source' },
  background: '#0b0b0c',
}

export type ChangeSettings = (changes: Partial<Settings>) => void
