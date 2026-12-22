import { describe, expect, it } from 'vitest'
import { createAnimation } from './animation'
import type { AsciiFrame, Picture, Settings, Source } from './types'

type Pixel = [red: number, green: number, blue: number, alpha?: number]

const BLACK: Pixel = [0, 0, 0]
const GREY: Pixel = [128, 128, 128]
const WHITE: Pixel = [255, 255, 255]
const CLEAR: Pixel = [255, 255, 255, 0]

function picture(width: number, height: number, pixelAt: (x: number, y: number) => Pixel): Picture {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [red, green, blue, alpha = 255] = pixelAt(x, y)
      data.set([red, green, blue, alpha], (y * width + x) * 4)
    }
  }
  return { width, height, data }
}

function still(picture: Picture): Source {
  return { kind: 'still', picture }
}

function settings(overrides: Partial<Settings> = {}): Settings {
  return {
    effect: 'none',
    speed: 1,
    density: 3,
    characters: [' ', '.', '#'],
    colour: { mode: 'source' },
    background: '#000000',
    ...overrides,
  }
}

function rows(frame: AsciiFrame): string[] {
  return Array.from({ length: frame.rows }, (_, row) =>
    frame.characters.slice(row * frame.columns, (row + 1) * frame.columns).join(''),
  )
}

function differences(a: AsciiFrame, b: AsciiFrame): number {
  return a.characters.filter((character, i) => character !== b.characters[i]).length
}

describe('conversion', () => {
  it('gives brighter areas heavier characters', () => {
    const source = still(picture(3, 1, (x) => [BLACK, GREY, WHITE][x]))
    expect(rows(createAnimation(source, settings()).frameAt(0))).toEqual([' .#'])
  })

  it('averages the pixels behind each character', () => {
    const source = still(picture(4, 2, (x) => [BLACK, WHITE, WHITE, WHITE][x]))
    const frame = createAnimation(source, settings({ density: 2 })).frameAt(0)
    expect(rows(frame)).toEqual(['.#'])
  })

  it('takes each colour from the matching area', () => {
    const source = still(picture(2, 1, (x) => (x === 0 ? [255, 0, 0] : [0, 0, 255])))
    const frame = createAnimation(source, settings({ density: 2 })).frameAt(0)
    expect([...frame.colours]).toEqual([255, 0, 0, 0, 0, 255])
  })

  it('leaves transparent areas blank even without a space in the Character Set', () => {
    const source = still(picture(2, 1, (x) => (x === 0 ? CLEAR : WHITE)))
    const frame = createAnimation(source, settings({ density: 2, characters: ['a', 'b'] })).frameAt(0)
    expect(rows(frame)).toEqual([' b'])
  })

  it('keeps proportions, allowing for characters being taller than wide', () => {
    const square = still(picture(100, 100, () => WHITE))
    const frame = createAnimation(square, settings({ density: 50 })).frameAt(0)
    expect([frame.columns, frame.rows]).toEqual([50, 30])
  })

  it('uses fewer columns for a very tall picture, so it stays within 300 rows', () => {
    const source = still(picture(20, 2000, () => WHITE))
    const frame = createAnimation(source, settings({ density: 110 })).frameAt(0)
    expect([frame.columns, frame.rows]).toEqual([5, 300])
  })

  it('shows at least one row of a very wide picture', () => {
    const source = still(picture(100, 1, () => WHITE))
    expect(createAnimation(source, settings({ density: 10 })).frameAt(0).rows).toBe(1)
  })
})

describe('Wave', () => {
  const stripes = still(picture(40, 40, (x) => (x % 10 < 5 ? WHITE : BLACK)))
  const animation = createAnimation(stripes, settings({ effect: 'wave', density: 40 }))

  it('moves the picture in between', () => {
    expect(rows(animation.frameAt(animation.loopMs / 4))).not.toEqual(rows(animation.frameAt(0)))
  })

  it('changes no more across the loop seam than between any other two moments', () => {
    const moments = Array.from({ length: 91 }, (_, i) =>
      animation.frameAt((i * animation.loopMs) / 90 - (i === 90 ? 1e-6 : 0)),
    )
    const changes = moments.slice(1).map((frame, i) => differences(moments[i], frame))
    expect(differences(moments[90], moments[0])).toBeLessThanOrEqual(Math.max(...changes))
    expect(changes[89]).toBeLessThanOrEqual(Math.max(...changes.slice(0, 89)))
  })

  it('returns the same ASCII Frame for the same inputs', () => {
    const again = createAnimation(stripes, settings({ effect: 'wave', density: 40 }))
    expect(again.frameAt(700)).toEqual(animation.frameAt(700))
  })
})
