export interface CharacterSetPreset {
  id: 'classic' | 'blocks' | 'binary' | 'dots'
  name: string
  /** Ordered from visually lightest to heaviest. */
  characters: string[]
}

export const CHARACTER_SETS: readonly CharacterSetPreset[] = [
  { id: 'classic', name: 'Classic ASCII', characters: [...' .:-=+*#%@'] },
  { id: 'blocks', name: 'Block shades', characters: [...' ░▒▓█'] },
  { id: 'binary', name: 'Binary', characters: [...' 10'] },
  { id: 'dots', name: 'Minimal dots', characters: [...' ·•●'] },
]

const CONTROL_OR_LINE_BREAK = /[\p{Cc}\p{Zl}\p{Zp}]/u

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

/**
 * Turns typed text into a Character Set, or null when nothing in it is visible.
 * It always starts with a blank, so that even one character leaves a recognisable shape.
 */
export function toCharacterSet(text: string, weigh: (character: string) => number): string[] | null {
  const typed = Array.from(segmenter.segment(text.normalize('NFC')), ({ segment }) => segment)
  const visible = [...new Set(typed)]
    .filter((character) => character !== ' ' && !CONTROL_OR_LINE_BREAK.test(character))
    .map((character) => ({ character, weight: weigh(character) }))
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => a.weight - b.weight)
  if (visible.length === 0) return null
  return [' ', ...visible.map(({ character }) => character)]
}
