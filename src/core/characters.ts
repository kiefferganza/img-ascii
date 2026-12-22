import { BLANK } from './grid'

/** Keeps a short Character Set from blanking out most of a dark picture. */
const MAX_SPACE_SHARE = 0.2

/** The only place a cell becomes a character. Edge matching would replace this. */
export function chooseCharacter(weight: number, characters: string[]): string {
  if (weight === BLANK) return ' '
  const share = 1 / characters.length
  if (characters[0] !== ' ' || characters.length === 1 || share <= MAX_SPACE_SHARE) {
    return pick(weight, characters, 0)
  }
  if (weight < MAX_SPACE_SHARE) return ' '
  return pick((weight - MAX_SPACE_SHARE) / (1 - MAX_SPACE_SHARE), characters, 1)
}

/** Spreads weights from 0 to 1 evenly over the characters from a starting index. */
function pick(weight: number, characters: string[], start: number): string {
  const index = start + Math.floor(weight * (characters.length - start))
  return characters[Math.min(index, characters.length - 1)]
}
