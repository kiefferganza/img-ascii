import { BLANK } from './grid'

/** The only place a cell becomes a character. Edge matching would replace this. */
export function chooseCharacter(weight: number, characters: string[]): string {
  if (weight === BLANK) return ' '
  const index = Math.floor(weight * characters.length)
  return characters[Math.min(index, characters.length - 1)]
}
