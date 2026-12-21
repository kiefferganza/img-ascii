import { decompressFrame, parseGIF, type ParsedGif } from 'gifuct-js'

export interface Gif {
  width: number
  height: number
  /** How many pictures it holds, at least one. */
  count: number
  lengthMs: number
  /** Decodes each picture as it is asked for. */
  pictures(): Iterable<GifPicture>
}

export interface GifPicture {
  startMs: number
  durationMs: number
  /** The whole picture as RGBA bytes. The next picture is drawn over the same bytes. */
  pixels: Uint8ClampedArray<ArrayBuffer>
}

type GifImage = Extract<ParsedGif['frames'][number], { image: unknown }>
type Area = GifImage['image']['descriptor']

const CLEAR_AFTER = 2
const RESTORE_AFTER = 3
/** The format allows 8. A damaged file can claim more, which would exhaust the decoder's memory. */
const MAX_CODE_SIZE = 8

export function openGif(bytes: ArrayBuffer): Gif {
  const parsed = parseGIF(bytes)
  const images = parsed.frames.filter(isWhole)
  if (parsed.header.signature !== 'GIF' || images.length === 0) throw new Error('Not a GIF')

  const { width, height } = parsed.lsd
  const durations = images.map(({ gce }) => shownFor(gce?.delay))
  return {
    width,
    height,
    count: images.length,
    lengthMs: durations.reduce((total, duration) => total + duration, 0),
    *pictures() {
      const pixels = new Uint8ClampedArray(width * height * 4)
      let startMs = 0
      for (const [i, image] of images.entries()) {
        const durationMs = durations[i]
        const { descriptor } = image.image
        const disposal = image.gce?.extras.disposal
        const before = disposal === RESTORE_AFTER ? pixels.slice() : undefined
        drawImage(pixels, width, height, image, parsed.gct)
        yield { startMs, durationMs, pixels }
        startMs += durationMs
        if (before) pixels.set(before)
        if (disposal === CLEAR_AFTER) clearArea(pixels, width, height, descriptor)
      }
    },
  }
}

function isWhole(frame: ParsedGif['frames'][number]): frame is GifImage {
  if (!('image' in frame)) return false
  const { descriptor, data } = frame.image
  return descriptor.width > 0 && descriptor.height > 0 && data.minCodeSize <= MAX_CODE_SIZE
}

/** Browsers slow down pictures that ask for almost no time, and GIFs are made to rely on it. */
function shownFor(hundredths = 0): number {
  return hundredths <= 1 ? 100 : hundredths * 10
}

function drawImage(
  target: Uint8ClampedArray,
  width: number,
  height: number,
  image: GifImage,
  globalColours: ParsedGif['gct'],
) {
  const { pixels, colorTable, transparentIndex } = decompressFrame(image, globalColours, false)
  forEachPixel(image.image.descriptor, width, height, (from, to) => {
    const index = pixels[from]
    const colour = colorTable?.[index]
    if (index === transparentIndex || !colour) return
    target[to] = colour[0]
    target[to + 1] = colour[1]
    target[to + 2] = colour[2]
    target[to + 3] = 255
  })
}

function clearArea(target: Uint8ClampedArray, width: number, height: number, area: Area) {
  forEachPixel(area, width, height, (_, to) => target.fill(0, to, to + 4))
}

/** Visits an image's pixels that fall inside the whole picture, with their place in each. */
function forEachPixel(
  area: Area,
  width: number,
  height: number,
  visit: (from: number, to: number) => void,
) {
  const right = Math.min(area.width, width - area.left)
  const bottom = Math.min(area.height, height - area.top)
  for (let y = 0; y < bottom; y++) {
    for (let x = 0; x < right; x++) {
      visit(y * area.width + x, ((area.top + y) * width + area.left + x) * 4)
    }
  }
}
