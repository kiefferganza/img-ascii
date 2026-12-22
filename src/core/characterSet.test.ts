import { describe, expect, it } from 'vitest'
import { createAnimation } from './animation'
import { CHARACTER_SETS, toCharacterSet } from './characterSet'
import type { Settings } from './types'

const WEIGHTS: Record<string, number> = { '.': 1, I: 3, T: 4, K: 6, é: 7, '👩‍🚀': 9, '🇵🇭': 10 }
const weigh = (character: string) => WEIGHTS[character] ?? 0

describe('custom characters', () => {
  it('are sorted from lightest to heaviest, after a blank for the darkest areas', () => {
    expect(toCharacterSet('KIT', weigh)).toEqual([' ', 'I', 'T', 'K'])
  })

  it('are de-duplicated', () => {
    expect(toCharacterSet('KITTIK', weigh)).toEqual([' ', 'I', 'T', 'K'])
  })

  it('keep the typed order when equally heavy', () => {
    expect(toCharacterSet('cab', () => 1)).toEqual([' ', 'c', 'a', 'b'])
  })

  it('are split where a person sees one character', () => {
    expect(toCharacterSet('🇵🇭👩‍🚀.', weigh)).toEqual([' ', '.', '👩‍🚀', '🇵🇭'])
  })

  it('treat the two encodings of an accented letter as one', () => {
    expect(toCharacterSet('e\u0301\u00e9', weigh)).toEqual([' ', '\u00e9'])
  })

  it('lose control characters and newlines, even if the font would draw them', () => {
    expect(toCharacterSet('K\r\n\t\u0000\u2028I', (c) => (c === 'K' ? 6 : 3))).toEqual([' ', 'I', 'K'])
  })

  it('lose anything without ink', () => {
    expect(toCharacterSet('K \u00a0\u200bI', weigh)).toEqual([' ', 'I', 'K'])
  })

  it('are not usable when empty or invisible', () => {
    expect(toCharacterSet('', weigh)).toBeNull()
    expect(toCharacterSet(' \n\t\u200b', weigh)).toBeNull()
  })
})

/** One cell per brightness, from 0 to 255. Undefined is transparent. */
function row(characters: string[], greys: (number | undefined)[]): string {
  const data = new Uint8ClampedArray(
    greys.flatMap((grey) => (grey === undefined ? [255, 255, 255, 0] : [grey, grey, grey, 255])),
  )
  const settings: Settings = {
    effect: 'none',
    speed: 1,
    density: greys.length,
    characters,
    colour: { mode: 'source' },
    background: '#000000',
  }
  const source = { kind: 'still' as const, picture: { width: greys.length, height: 1, data } }
  return createAnimation(source, settings).frameAt(0).characters.join('')
}

describe('a picture made with a small Character Set', () => {
  it('leaves only the darkest areas blank for a single character', () => {
    const characters = toCharacterSet('K', weigh)!
    expect(characters).toEqual([' ', 'K'])
    expect(row(characters, [0, 40, 60, 128, 255])).toBe('  KKK')
  })

  it('spreads a few characters over everything that is not darkest', () => {
    expect(row(toCharacterSet('KIT', weigh)!, [0, 60, 100, 128, 200, 255])).toBe(' IITKK')
  })

  it('keeps transparent areas blank when the Character Set has no space', () => {
    expect(row(['I', 'K'], [undefined, 0, 255])).toBe(' IK')
  })
})

describe('presets', () => {
  it('offers four, lightest character first', () => {
    expect(CHARACTER_SETS.map(({ name, characters }) => [name, characters.join('')])).toEqual([
      ['Classic ASCII', ' .:-=+*#%@'],
      ['Block shades', ' ░▒▓█'],
      ['Binary', ' 10'],
      ['Minimal dots', ' ·•●'],
    ])
  })
})
