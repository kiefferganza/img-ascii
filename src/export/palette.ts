import { nearestColorIndex, quantize, type Rgb } from 'gifenc'

const MAX_COLOURS = 256

export interface Palette {
  colours: Rgb[]
  /** Turns drawn pixels into positions in `colours`. */
  indexOf(pixels: Uint8ClampedArray): Uint8Array
}

/**
 * Builds one palette for a whole Animation. Sharing the palette, and the choice made for each
 * colour, means a pixel that does not change between frames never flickers.
 */
export function createPalette(samples: Uint8ClampedArray[], background: Rgb): Palette {
  const pixels = new Uint8ClampedArray(samples.reduce((total, sample) => total + sample.length, 0))
  let offset = 0
  for (const sample of samples) {
    pixels.set(sample, offset)
    offset += sample.length
  }

  const colours = quantize(pixels, MAX_COLOURS)
  const backgroundIndex = nearestColorIndex(colours, background)
  colours[backgroundIndex] = background

  const chosen = new Int16Array(1 << 16).fill(-1)
  chosen[bin(...background)] = backgroundIndex

  return {
    colours,
    indexOf(pixels) {
      const indexes = new Uint8Array(pixels.length / 4)
      for (let i = 0; i < indexes.length; i++) {
        const red = pixels[i * 4]
        const green = pixels[i * 4 + 1]
        const blue = pixels[i * 4 + 2]
        const key = bin(red, green, blue)
        if (chosen[key] === -1) chosen[key] = nearestColorIndex(colours, [red, green, blue])
        indexes[i] = chosen[key]
      }
      return indexes
    },
  }
}

/** Groups colours too close to tell apart into one 16-bit number, as `quantize` does. */
function bin(red: number, green: number, blue: number): number {
  return ((red >> 3) << 11) | ((green >> 2) << 5) | (blue >> 3)
}
