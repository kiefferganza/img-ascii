import { describe, expect, it } from 'vitest'
import { frameText } from './frameText'
import type { AsciiFrame } from './types'

function frame(columns: number, rows: number, characters: string): AsciiFrame {
  return {
    columns,
    rows,
    characters: [...characters],
    colours: new Uint8ClampedArray(columns * rows * 3).fill(200),
  }
}

describe('frameText', () => {
  it('puts each row on its own line', () => {
    expect(frameText(frame(3, 2, 'abcdef'))).toBe('abc\ndef')
  })

  it('keeps the spaces before and between characters', () => {
    expect(frameText(frame(4, 2, '  # # .#'))).toBe('  #\n# .#')
  })

  it('drops the invisible spaces at the end of a row', () => {
    expect(frameText(frame(4, 2, '#   ##  '))).toBe('#\n##')
  })

  it('keeps blank rows, so every row stays in its place', () => {
    expect(frameText(frame(2, 5, '   #   #  '))).toBe('\n #\n\n #\n')
  })

  it('counts a character outside the basic plane as one column', () => {
    expect(frameText(frame(2, 2, '𝄞a b'))).toBe('𝄞a\n b')
  })
})
