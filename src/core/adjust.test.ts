import { describe, expect, it } from 'vitest'
import { createAnimation } from './animation'
import type { AsciiFrame, Settings, Source } from './types'

/** One row of pixels, each red, green, blue, alpha. */
function strip(...pixels: number[][]): Source {
  const picture = { width: pixels.length, height: 1, data: new Uint8ClampedArray(pixels.flat()) }
  return { kind: 'still', picture }
}

const BLACK = [0, 0, 0, 255]
const GREY = [128, 128, 128, 255]
const WHITE = [255, 255, 255, 255]
const RED = [255, 0, 0, 255]
const CLEAR = [255, 255, 255, 0]

function settings(overrides: Partial<Settings> = {}): Settings {
  return {
    effect: 'none',
    speed: 1,
    density: 3,
    characters: ['a', 'b', 'c'],
    colour: { mode: 'source' },
    background: '#000000',
    ...overrides,
  }
}

const text = (frame: AsciiFrame) => frame.characters.join('')

describe('background', () => {
  const shades = strip(BLACK, GREY, WHITE)

  it.each([
    ['#000000', 'abc'],
    ['#0000ff', 'abc'],
    ['#ffffff', 'cba'],
    ['#ffff00', 'cba'],
  ])('on %s draws black, grey and white as %s', (background, expected) => {
    expect(text(createAnimation(shades, settings({ background })).frameAt(0))).toBe(expected)
  })

  it('leaves transparent areas blank on a light background', () => {
    const source = strip(BLACK, CLEAR, WHITE)
    const frame = createAnimation(source, settings({ background: '#ffffff' })).frameAt(0)
    expect(text(frame)).toBe('c a')
  })
})

describe('Density', () => {
  it('sets the number of columns', () => {
    const source = strip(BLACK, BLACK, WHITE, WHITE)
    expect(text(createAnimation(source, settings({ density: 2 })).frameAt(0))).toBe('ac')
    expect(text(createAnimation(source, settings({ density: 4 })).frameAt(0))).toBe('aacc')
  })
})

describe('speed', () => {
  const source = strip(BLACK, GREY, WHITE, BLACK, GREY, WHITE)
  const at = (speed: number) =>
    createAnimation(source, settings({ effect: 'wave', density: 6, speed }))

  it('shortens the loop', () => {
    expect([at(0.5).loopMs, at(1).loopMs, at(2).loopMs]).toEqual([8000, 4000, 2000])
  })

  it('reaches the same ASCII Frame sooner', () => {
    expect(at(2).frameAt(1000)).toEqual(at(1).frameAt(2000))
    expect(at(2).frameAt(1000)).not.toEqual(at(1).frameAt(1000))
  })
})

describe('colour mode', () => {
  const source = strip(RED, WHITE)

  it('Source Colour keeps the colours of the Source', () => {
    const frame = createAnimation(source, settings({ density: 2 })).frameAt(0)
    expect([...frame.colours]).toEqual([255, 0, 0, 255, 255, 255])
  })

  it.each(['none', 'wave'] as const)(
    'Single Colour gives every character the chosen colour with Effect %s',
    (effect) => {
      const colour = { mode: 'single', colour: '#12ab00' } as const
      const frame = createAnimation(source, settings({ density: 2, effect, colour })).frameAt(0)
      expect([...frame.colours]).toEqual([18, 171, 0, 18, 171, 0])
    },
  )

  it('Single Colour still chooses characters by brightness', () => {
    const colour = { mode: 'single', colour: '#12ab00' } as const
    expect(text(createAnimation(source, settings({ density: 2, colour })).frameAt(0))).toBe('ac')
  })
})
