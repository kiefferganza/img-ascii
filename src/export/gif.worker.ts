import { GIFEncoder, type Rgb } from 'gifenc'
import { createAnimation } from '../core/animation'
import { drawFrame } from '../render/drawFrame'
import type { GifReply, GifRequest } from './exportGif'
import { createPalette } from './palette'
import { exportSize, frameTimes, gifDelays } from './plan'

const FRAMES_PER_SECOND = 15
const LONG_SIDE = 640
const PALETTE_SAMPLES = 8

const reply = (message: GifReply) => self.postMessage(message)

self.onmessage = ({ data: { source, settings } }: MessageEvent<GifRequest>) => {
  const animation = createAnimation(source, settings)
  const { width, height } = exportSize(source.picture, LONG_SIDE)
  const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('No 2D canvas in this worker')

  const pixelsAt = (ms: number) => {
    drawFrame(context, animation.frameAt(ms), settings.background)
    return context.getImageData(0, 0, width, height).data
  }

  const times = frameTimes(animation.loopMs, FRAMES_PER_SECOND)
  const delays = gifDelays(animation.loopMs, times.length)
  const samples = Array.from({ length: PALETTE_SAMPLES }, (_, i) =>
    pixelsAt((i * animation.loopMs) / PALETTE_SAMPLES),
  )
  const palette = createPalette(samples, toRgb(settings.background))

  const gif = GIFEncoder()
  times.forEach((ms, i) => {
    gif.writeFrame(palette.indexOf(pixelsAt(ms)), width, height, {
      delay: delays[i] * 10,
      ...(i === 0 && { palette: palette.colours, repeat: 0 }),
    })
    reply({ type: 'progress', progress: (i + 1) / times.length })
  })
  gif.finish()
  reply({ type: 'done', file: new Blob([gif.bytes()], { type: 'image/gif' }) })
}

function toRgb(hex: string): Rgb {
  const value = parseInt(hex.slice(1), 16)
  return [value >> 16, (value >> 8) & 255, value & 255]
}
