import type { Page } from '@playwright/test'

export interface TestVideo {
  format: 'mp4' | 'webm'
  /** One picture each, as the colours of the left and right halves. */
  pictures: [left: string, right: string][]
  framesPerSecond: number
  width?: number
  height?: number
  /** Degrees clockwise, stored in the file as a phone does. */
  rotation?: 0 | 90 | 180 | 270
}

/** Encodes a video in the page, so tests need no fixture files. */
export async function makeTestVideo(page: Page, video: TestVideo): Promise<Buffer> {
  const isLoaded = await page.evaluate(() => 'Mediabunny' in window)
  if (!isLoaded) {
    await page.addScriptTag({ path: 'node_modules/mediabunny/dist/bundles/mediabunny.min.cjs' })
  }
  const base64 = await page.evaluate(async (video) => {
    const { format, pictures, framesPerSecond, width = 160, height = 160, rotation = 0 } = video
    const bunny = (window as unknown as { Mediabunny: typeof import('mediabunny') }).Mediabunny
    const canvas = new OffscreenCanvas(width, height)
    const context = canvas.getContext('2d')!
    const target = new bunny.BufferTarget()
    const output = new bunny.Output({
      format: format === 'mp4' ? new bunny.Mp4OutputFormat() : new bunny.WebMOutputFormat(),
      target,
    })
    const source = new bunny.CanvasSource(canvas, {
      codec: format === 'mp4' ? 'avc' : 'vp8',
      bitrate: 1_000_000,
      keyFrameInterval: 1,
    })
    output.addVideoTrack(source, { rotation })
    await output.start()
    for (const [i, [left, right]] of pictures.entries()) {
      context.fillStyle = left
      context.fillRect(0, 0, width / 2, height)
      context.fillStyle = right
      context.fillRect(width / 2, 0, width / 2, height)
      await source.add(i / framesPerSecond, 1 / framesPerSecond)
    }
    await output.finalize()
    const url = await new Promise<string>((done) => {
      const reader = new FileReader()
      reader.onload = () => done(reader.result as string)
      reader.readAsDataURL(new Blob([target.buffer!]))
    })
    return url.split(',')[1]
  }, video)
  return Buffer.from(base64, 'base64')
}
