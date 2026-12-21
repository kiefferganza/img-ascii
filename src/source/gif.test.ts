import type { Rgb } from 'gifenc'
import { describe, expect, it } from 'vitest'
import { openGif } from './gif'
import { makeTestGif, type TestImage } from './makeTestGif'

const PALETTE: Rgb[] = [
  [0, 0, 0],
  [255, 0, 0],
  [0, 255, 0],
  [0, 0, 255],
]
const NAMES = new Map([
  ['0,0,0,255', 'k'],
  ['255,0,0,255', 'r'],
  ['0,255,0,255', 'g'],
  ['0,0,255,255', 'b'],
])

function open(...images: TestImage[]) {
  return openGif(makeTestGif(PALETTE, images).buffer)
}

/** Each picture as one letter per pixel, with a dot where it is transparent. */
function pictures(...images: TestImage[]): string[] {
  return Array.from(open(...images).pictures(), ({ pixels }) =>
    Array.from({ length: pixels.length / 4 }, (_, i) =>
      pixels[i * 4 + 3] === 0 ? '.' : (NAMES.get(pixels.slice(i * 4, i * 4 + 4).join()) ?? '?'),
    ).join(''),
  )
}

const FULL_RED = { width: 2, pixels: [1, 1, 1, 1] }

describe('openGif', () => {
  it('reports the size and the times of each picture', () => {
    const gif = open(
      { ...FULL_RED, delay: 5 },
      { ...FULL_RED, delay: 70 },
      { ...FULL_RED, delay: 12 },
    )
    expect(gif).toMatchObject({ width: 2, height: 2, count: 3, lengthMs: 870 })
    expect(Array.from(gif.pictures(), ({ startMs, durationMs }) => [startMs, durationMs])).toEqual([
      [0, 50],
      [50, 700],
      [750, 120],
    ])
  })

  it('shows pictures with almost no delay for 100 ms, as browsers do', () => {
    const gif = open(...[0, 1, 2, 3].map((delay) => ({ ...FULL_RED, delay })))
    expect(Array.from(gif.pictures(), ({ durationMs }) => durationMs)).toEqual([100, 100, 20, 30])
  })

  it('draws a changed part over the picture before it', () => {
    expect(
      pictures(FULL_RED, { width: 1, pixels: [2], left: 1 }, { width: 2, pixels: [3, 3], top: 1 }),
    ).toEqual(['rrrr', 'rgrr', 'rgbb'])
  })

  it('leaves the picture below alone where an image is transparent', () => {
    const second = { width: 2, pixels: [0, 2, 0, 0], transparentIndex: 0, dispose: 1 }
    expect(pictures(FULL_RED, second)).toEqual(['rrrr', 'rgrr'])
  })

  it('clears an image marked for clearing, and only its own area', () => {
    const cleared = { width: 1, pixels: [2, 2], left: 1, dispose: 2 }
    expect(pictures(FULL_RED, cleared, { width: 1, pixels: [3] })).toEqual(['rrrr', 'rgrg', 'b.r.'])
  })

  it('puts back what was under an image marked for restoring', () => {
    const passing = { width: 1, pixels: [2, 2], left: 1, dispose: 3 }
    expect(pictures(FULL_RED, passing, { width: 1, pixels: [3], top: 1 })).toEqual([
      'rrrr',
      'rgrg',
      'rrbr',
    ])
  })

  it('ignores the parts of an image outside the picture', () => {
    expect(pictures(FULL_RED, { width: 2, pixels: [2, 2, 2, 2], left: 1, top: 1 })).toEqual([
      'rrrr',
      'rrrg',
    ])
  })

  it('starts again from the first picture each time', () => {
    const gif = open(FULL_RED, { width: 1, pixels: [2] })
    const all = () => Array.from(gif.pictures(), ({ pixels }) => pixels.join())
    expect(all()).toEqual(all())
  })

  it('refuses bytes that are not a GIF', () => {
    expect(() => openGif(new TextEncoder().encode('not a picture at all').buffer)).toThrow()
    expect(() => openGif(new ArrayBuffer(0))).toThrow()
    expect(() => openGif(makeTestGif(PALETTE, [FULL_RED]).slice(0, 20).buffer)).toThrow()
  })
})
