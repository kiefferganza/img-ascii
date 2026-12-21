import { describe, expect, it } from 'vitest'
import { createAnimation } from './animation'
import type { AsciiFrame, EffectName, Settings, Source } from './types'

const SIDE = 20

/** Flat pictures, each with a transparent first column, shown for the given times. */
function moving(...pictures: [level: number, durationMs: number][]): Source {
  return {
    kind: 'moving',
    pictures: pictures.map(([level, durationMs]) => {
      const data = new Uint8ClampedArray(SIDE * SIDE * 4)
      for (let i = 0; i < SIDE * SIDE; i++) {
        data.set([level, level, level, i % SIDE === 0 ? 0 : 255], i * 4)
      }
      return { picture: { width: SIDE, height: SIDE, data }, durationMs }
    }),
  }
}

function settings(overrides: Partial<Settings> = {}): Settings {
  return {
    effect: 'none',
    speed: 1,
    density: SIDE,
    characters: ['a', 'b', 'c'],
    colour: { mode: 'source' },
    background: '#000000',
    ...overrides,
  }
}

const firstRow = (frame: AsciiFrame) => frame.characters.slice(0, 4).join('')
const text = (frame: AsciiFrame) => frame.characters.join('')

const DARK = 0
const MIDDLE = 128
const BRIGHT = 255

describe('a Moving Source with no Effect', () => {
  const source = moving([DARK, 100], [MIDDLE, 300], [BRIGHT, 200])

  it('plays each picture for its own time and then repeats', () => {
    const animation = createAnimation(source, settings())
    const shown = [0, 99, 100, 399, 400, 599, 600, 700].map((ms) => firstRow(animation.frameAt(ms)))
    expect(shown).toEqual([' aaa', ' aaa', ' bbb', ' bbb', ' ccc', ' ccc', ' aaa', ' bbb'])
  })

  it('loops at its own length, however short, and is complete from the start', () => {
    expect(createAnimation(source, settings())).toMatchObject({ loopMs: 600, completeAtMs: 0 })
  })

  it('plays faster at a higher speed', () => {
    const animation = createAnimation(source, settings({ speed: 2 }))
    expect(animation.loopMs).toBe(300)
    expect([49, 50, 199, 200].map((ms) => firstRow(animation.frameAt(ms)))).toEqual([
      ' aaa',
      ' bbb',
      ' bbb',
      ' ccc',
    ])
  })

  it('gives every picture its weight from the background', () => {
    const animation = createAnimation(source, settings({ background: '#ffffff' }))
    expect([0, 100, 400].map((ms) => firstRow(animation.frameAt(ms)))).toEqual([
      ' ccc',
      ' bbb',
      ' aaa',
    ])
  })
})

describe('the loop of a Moving Source with an Effect', () => {
  it.each([
    // Long enough: the Source sets the length, and a hold comes out of it.
    ['wave', 9000, 9000, 0],
    ['shimmer', 4000, 4000, 0],
    ['reveal', 9000, 9000, 7000],
    ['rain', 10000, 10000, 8000],
    // Too short: whole repeats, until the loop is as long as the Effect needs.
    ['wave', 1500, 4500, 0],
    ['shimmer', 300, 4200, 0],
    ['reveal', 1500, 6000, 4000],
    ['rain', 3000, 9000, 7000],
  ] as const)('%s on %i ms lasts %i ms and is complete at %i ms', (effect, sourceMs, loopMs, at) => {
    const source = moving([DARK, sourceMs / 2], [BRIGHT, sourceMs / 2])
    expect(createAnimation(source, settings({ effect }))).toMatchObject({ loopMs, completeAtMs: at })
    expect(createAnimation(source, settings({ effect, speed: 2 }))).toMatchObject({
      loopMs: loopMs / 2,
      completeAtMs: at / 2,
    })
  })

  it('does not repeat once more because of rounded picture times', () => {
    const pictures = Array.from({ length: 30 }, (): [number, number] => [MIDDLE, 33.33])
    expect(createAnimation(moving(...pictures), settings({ effect: 'wave' })).loopMs).toBeCloseTo(
      3999.6,
      6,
    )
  })
})

describe.each<EffectName>(['wave', 'shimmer', 'reveal', 'rain'])('%s on a Moving Source', (effect) => {
  const source = moving([DARK, 4000], [BRIGHT, 4000])
  const animation = createAnimation(source, settings({ effect }))

  it('changes over time while the Source shows one picture', () => {
    const quiet = moving([MIDDLE, 4000], [MIDDLE, 4000])
    const { frameAt } = createAnimation(quiet, settings({ effect, characters: [...' .:-=+*#%@'] }))
    expect(frameAt(1500)).not.toEqual(frameAt(2600))
  })

  it('returns the same ASCII Frame for the same inputs, in any order', () => {
    const again = createAnimation(source, settings({ effect }))
    const late = again.frameAt(6500)
    expect(again.frameAt(2500)).toEqual(animation.frameAt(2500))
    expect(animation.frameAt(6500)).toEqual(late)
  })
})

describe.each(['reveal', 'rain'] as const)('%s on a Moving Source', (effect) => {
  const source = moving([DARK, 7000], [MIDDLE, 1000], [BRIGHT, 1000])

  it('starts empty, then holds the finished picture while the Source keeps moving', () => {
    const animation = createAnimation(source, settings({ effect }))
    const plain = createAnimation(source, settings())
    expect(text(animation.frameAt(0)).trim()).toBe('')
    expect(text(animation.frameAt(4000))).not.toBe(text(plain.frameAt(4000)))
    expect(firstRow(animation.frameAt(7000))).toBe(' bbb')
    expect(firstRow(animation.frameAt(8999))).toBe(' ccc')
    for (const ms of [7000, 7999, 8000, 8999]) {
      expect(animation.frameAt(ms)).toEqual(plain.frameAt(ms))
    }
  })

  it.each([0.3, 0.7, 1.1, 1.7, 3])('is complete at completeAtMs at speed %f', (speed) => {
    const still = moving([MIDDLE, 4500], [MIDDLE, 4500])
    const animation = createAnimation(still, settings({ effect, speed }))
    const plain = createAnimation(still, settings())
    expect(animation.frameAt(animation.completeAtMs)).toEqual(plain.frameAt(0))
  })
})

it('an Effect sees each picture weighed for a light background', () => {
  const source = moving([DARK, 4000], [BRIGHT, 4000])
  const animation = createAnimation(source, settings({ effect: 'wave', background: '#ffffff' }))
  // The Wave dims the heaviest character in places, but never swaps heavy for light.
  expect(text(animation.frameAt(1000))).toMatch(/c/)
  expect(text(animation.frameAt(1000))).not.toMatch(/a/)
  expect(text(animation.frameAt(5000))).toMatch(/^[ a]+$/)
})
