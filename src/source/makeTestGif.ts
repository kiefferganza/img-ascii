import { createRequire } from 'node:module'
import type { Rgb } from 'gifenc'

// Playwright runs in plain Node, which cannot see gifenc's named exports through an import.
const { GIFEncoder }: typeof import('gifenc') = createRequire(import.meta.url)('gifenc')

declare module 'gifenc' {
  interface FrameOptions {
    transparent?: boolean
    transparentIndex?: number
    dispose?: number
  }
}

export interface TestImage {
  /** One palette position per pixel. */
  pixels: number[]
  width: number
  /** Where the image sits in the whole picture. The first image must fill it. */
  left?: number
  top?: number
  /** Hundredths of a second. */
  delay?: number
  dispose?: number
  /** The palette position that leaves the picture below untouched. */
  transparentIndex?: number
}

/** Builds a GIF for tests, including images that cover only part of the picture. */
export function makeTestGif(palette: Rgb[], images: TestImage[]): Uint8Array<ArrayBuffer> {
  const gif = GIFEncoder()
  const corners = images.map(({ pixels, width, delay = 10, dispose, transparentIndex }, i) => {
    const start = gif.bytes().length
    gif.writeFrame(Uint8Array.from(pixels), width, pixels.length / width, {
      delay: delay * 10,
      dispose,
      transparent: transparentIndex !== undefined,
      transparentIndex,
      ...(i === 0 && { palette }),
    })
    return start + GRAPHIC_CONTROL_LENGTH + 1
  })
  gif.finish()

  const bytes = gif.bytes()
  const view = new DataView(bytes.buffer, bytes.byteOffset)
  images.forEach(({ left = 0, top = 0 }, i) => {
    if (i === 0) return
    // gifenc places every image at the top left corner, so the position is written over.
    view.setUint16(corners[i], left, true)
    view.setUint16(corners[i] + 2, top, true)
  })
  return bytes
}

const GRAPHIC_CONTROL_LENGTH = 8
