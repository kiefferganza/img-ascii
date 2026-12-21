import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { makeTestGif, type TestImage } from '../src/source/makeTestGif'
import { readGif } from './gif'
import { makeTestVideo, type TestVideo } from './makeTestVideo'

const RED = 1
const GREEN = 2
const BLUE = 3
const PALETTE: [number, number, number][] = [
  [0, 0, 0],
  [255, 0, 0],
  [0, 255, 0],
  [90, 90, 255],
]
const SIDE = 40

const art = (page: Page) => page.getByRole('img', { name: 'ASCII animation' })
const effect = (page: Page, name: string) => page.getByRole('radio', { name })
const pixels = (page: Page) => art(page).evaluate((c: HTMLCanvasElement) => c.toDataURL())

/** The main colour of the left and right halves of the art, or a dot where a half is empty. */
const halves = (page: Page) =>
  art(page).evaluate((canvas: HTMLCanvasElement) => {
    const { width, height } = canvas
    const context = canvas.getContext('2d')!
    return [0, width / 2]
      .map((left) => {
        const { data } = context.getImageData(left, 0, width / 2, height)
        const totals = [0, 0, 0]
        for (let i = 0; i < data.length; i++) if (i % 4 < 3) totals[i % 4] += data[i]
        const most = Math.max(...totals)
        return most / (data.length / 4) < 20 ? '.' : 'rgb'[totals.indexOf(most)]
      })
      .join('')
  })

const full = (colour: number, delay: number): TestImage => ({
  width: SIDE,
  pixels: Array(SIDE * SIDE).fill(colour),
  delay,
})

const rightHalf = (colour: number, delay: number): TestImage => ({
  width: SIDE / 2,
  pixels: Array((SIDE * SIDE) / 2).fill(colour),
  left: SIDE / 2,
  delay,
})

/** Time moves only when a test says so, which makes each picture's timing exact. */
async function holdTime(page: Page) {
  await page.addInitScript(() => {
    let now = 0
    let callbacks: FrameRequestCallback[] = []
    performance.now = () => now
    window.requestAnimationFrame = (callback) => callbacks.push(callback)
    window.cancelAnimationFrame = (id) => {
      callbacks[id - 1] = () => {}
    }
    window.addEventListener('advance', (event) => {
      now += (event as CustomEvent<number>).detail
      const due = callbacks
      callbacks = []
      due.forEach((callback) => callback(now))
    })
  })
}

const advance = (page: Page, ms: number) =>
  page.evaluate((detail) => {
    window.dispatchEvent(new CustomEvent('advance', { detail }))
  }, ms)

async function openPage(page: Page) {
  await page.goto('/')
  await expect.poll(() => art(page).evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(300)
}

const supply = (page: Page, name: string, mimeType: string, bytes: Uint8Array) =>
  page.getByLabel('Image file').setInputFiles({ name, mimeType, buffer: Buffer.from(bytes) })

const supplyGif = (page: Page, images: TestImage[]) =>
  supply(page, 'moving.gif', 'image/gif', makeTestGif(PALETTE, images))

test('a GIF plays with its own timing, and its partial pictures are complete', async ({ page }) => {
  await holdTime(page)
  await openPage(page)
  await supplyGif(page, [
    full(RED, 100),
    { ...rightHalf(GREEN, 20), dispose: 3 },
    { ...rightHalf(BLUE, 50), dispose: 2 },
    { ...rightHalf(0, 30), transparentIndex: 0 },
  ])
  await expect.poll(() => halves(page)).toBe('rr')
  await expect(effect(page, 'None')).toBeChecked()

  const shown: string[] = []
  for (const ms of [990, 20, 180, 20, 480, 20, 280, 20]) {
    await advance(page, ms)
    shown.push(await halves(page))
  }
  expect(shown).toEqual(['rr', 'rg', 'rg', 'rb', 'rb', 'r.', 'r.', 'rr'])
})

test('a new Source sets the first Effect and keeps the other settings', async ({ page }) => {
  await openPage(page)
  await page.getByLabel('Speed').fill('2')
  await page.getByLabel('Density').fill('40')
  await effect(page, 'Rain').check()

  await supplyGif(page, [full(RED, 20), full(GREEN, 20)])
  await expect(effect(page, 'None')).toBeChecked()
  const first = await pixels(page)
  await expect.poll(() => pixels(page), 'the GIF moves by itself').not.toBe(first)

  await supplyGif(page, [full(BLUE, 20)])
  await expect(effect(page, 'Wave'), 'one picture makes a Still Source').toBeChecked()
  await expect.poll(() => halves(page)).toBe('bb')
  await expect(page.getByLabel('Speed')).toHaveValue('2')
  await expect(page.getByLabel('Density')).toHaveValue('40')
})

test('a GIF works without built-in GIF decoding', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'ImageDecoder')
  })
  await openPage(page)
  await supplyGif(page, [full(GREEN, 20), full(BLUE, 20)])
  await expect.poll(() => halves(page)).toBe('gg')
  await expect.poll(() => halves(page)).toBe('bb')
})

test('every Effect runs over a short GIF, which exports as whole repeats', async ({ page }) => {
  await openPage(page)
  await supplyGif(page, [full(RED, 80), full(GREEN, 70)])
  await expect(effect(page, 'None')).toBeChecked()
  for (const name of ['Reveal', 'Wave', 'Shimmer', 'Rain']) {
    await effect(page, name).check()
    const before = await pixels(page)
    await expect.poll(() => pixels(page), `${name} moves`).not.toBe(before)
  }

  await effect(page, 'Reveal').check()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export GIF' }).click()
  const exported = readGif(await readFile(await (await downloading).path()))
  expect(exported).toMatchObject({ width: 640, height: 640, duration: 600, frames: 90 })
})

test('a damaged GIF explains itself and keeps the current Animation', async ({ page }) => {
  await openPage(page)
  await supplyGif(page, [full(RED, 20), full(RED, 20)])
  await expect.poll(() => halves(page)).toBe('rr')
  await supply(page, 'broken.gif', 'image/gif', new TextEncoder().encode('GIF89a and then nothing'))
  await expect(page.getByRole('alert')).toContainText('could not be read')
  expect(await halves(page)).toBe('rr')
})

const [R, G, B] = ['#ff0000', '#00ff00', '#5a5aff']

const supplyVideo = async (page: Page, video: TestVideo) => {
  const type = `video/${video.format}`
  await supply(page, `moving.${video.format}`, type, await makeTestVideo(page, video))
}

const slider = (page: Page) => page.getByRole('slider', { name: 'Start' })
const notice = (page: Page) => page.getByRole('region', { name: 'Part to use' }).locator('p')

for (const format of ['mp4', 'webm'] as const) {
  test(`a ${format} video plays with its own timing and no Effect`, async ({ page }) => {
    await holdTime(page)
    await openPage(page)
    await supplyVideo(page, { format, framesPerSecond: 2, pictures: [[R, G], [G, B], [B, R]] })
    await expect.poll(() => halves(page)).toBe('rg')
    await expect(effect(page, 'None')).toBeChecked()
    await expect(slider(page)).toBeHidden()

    const shown: string[] = []
    for (const ms of [490, 20, 480, 20, 480, 20]) {
      await advance(page, ms)
      shown.push(await halves(page))
    }
    expect(shown).toEqual(['rg', 'gb', 'gb', 'br', 'br', 'rg'])
  })
}

test('a phone video recorded in portrait is the right way up', async ({ page }) => {
  await openPage(page)
  await supplyVideo(page, {
    format: 'mp4',
    framesPerSecond: 10,
    pictures: Array(10).fill([R, G]),
    width: 320,
    height: 160,
    rotation: 90,
  })
  const size = () => art(page).evaluate((c: HTMLCanvasElement) => c.width / c.height)
  await expect.poll(size).toBeCloseTo(0.5, 1)
  const [top, bottom] = await art(page).evaluate((canvas: HTMLCanvasElement) => {
    const { width, height } = canvas
    return [0, height / 2 + 10].map((y) => {
      const { data } = canvas.getContext('2d')!.getImageData(0, y, width, height / 2 - 10)
      const totals = [0, 0, 0, 0]
      data.forEach((value, i) => (totals[i % 4] += value))
      return totals
    })
  })
  expect(top[0], 'red on top').toBeGreaterThan(top[1] * 3)
  expect(bottom[1], 'green below').toBeGreaterThan(bottom[0] * 3)
})

/** Notes which parts of a video are decoded, and how many decoders are open together. */
async function watchDecoders(page: Page) {
  await page.addInitScript(() => {
    const seen = { times: [] as number[], open: 0, mostOpen: 0, made: 0 }
    Object.assign(window, { seen })
    const RealDecoder = window.VideoDecoder
    window.VideoDecoder = class extends RealDecoder {
      constructor(init: VideoDecoderInit) {
        super(init)
        seen.made++
        seen.mostOpen = Math.max(seen.mostOpen, ++seen.open)
      }
      decode(chunk: EncodedVideoChunk) {
        seen.times.push(chunk.timestamp / 1e6)
        super.decode(chunk)
      }
      close() {
        if (this.state !== 'closed') seen.open--
        super.close()
      }
    }
  })
}

interface Seen {
  times: number[]
  open: number
  mostOpen: number
  made: number
}

const decoded = (page: Page) => page.evaluate(() => (window as unknown as { seen: Seen }).seen)

/** Red for 5 seconds, green for 10, then blue for 5. */
const LONG: [string, string][] = Array.from({ length: 200 }, (_, i) =>
  i < 50 ? [R, R] : i < 150 ? [G, G] : [B, B],
)

test('a long video uses its first 10 seconds until the start is moved', async ({ page }) => {
  await watchDecoders(page)
  await openPage(page)
  await supplyVideo(page, { format: 'mp4', framesPerSecond: 10, pictures: LONG })
  await expect(notice(page)).toHaveText('This lasts 20.0 seconds, so only the first 10 are used.')
  await expect(slider(page)).toHaveValue('0')
  await expect.poll(() => halves(page)).toBe('rr')
  expect(Math.max(...(await decoded(page)).times)).toBeLessThan(14)

  await page.evaluate(() => (window as unknown as { seen: Seen }).seen.times.splice(0))
  await effect(page, 'Shimmer').check()
  await slider(page).press('End')
  await expect(slider(page)).toHaveValue('10000')
  await expect.poll(() => halves(page), 'the new start shows first').toBe('gg')
  await expect(notice(page)).toHaveText('This lasts 20.0 seconds, so only 10 of them are used.')
  await expect(effect(page, 'Shimmer'), 'the Effect is kept').toBeChecked()
  expect(Math.min(...(await decoded(page)).times)).toBeGreaterThan(8)

  await supplyVideo(page, { format: 'mp4', framesPerSecond: 10, pictures: LONG.slice(150) })
  await expect.poll(() => halves(page)).toBe('bb')
  await expect(slider(page)).toBeHidden()
  await expect(notice(page)).toBeEmpty()
})

test('dragging the start stops stale work, and the last position wins', async ({ page }) => {
  await watchDecoders(page)
  await openPage(page)
  await supplyVideo(page, { format: 'mp4', framesPerSecond: 10, pictures: LONG })
  await expect(slider(page)).toBeVisible()
  await slider(page).evaluate(async (input: HTMLInputElement) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    for (let start = 100; start <= 8000; start += 100) {
      set.call(input, start)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await new Promise((resume) => setTimeout(resume, 5))
    }
  })
  await expect(page.getByText('Reading your file…')).toBeHidden()
  await expect(slider(page)).toHaveValue('8000')
  await expect.poll(() => halves(page)).toBe('gg')

  const { open, mostOpen, times } = await decoded(page)
  expect(mostOpen).toBe(1)
  expect(open).toBe(0)
  // Finishing all 80 reads would decode at least 8000 pictures.
  expect(times.length).toBeLessThan(4000)
})

test('the limit and the start apply to a GIF', async ({ page }) => {
  await openPage(page)
  await supplyGif(page, [full(RED, 600), rightHalf(GREEN, 600), full(BLUE, 600)])
  await expect(notice(page)).toHaveText('This lasts 18.0 seconds, so only the first 10 are used.')
  await expect.poll(() => halves(page)).toBe('rr')
  await slider(page).fill('7000')
  await expect.poll(() => halves(page), 'the partial picture is complete').toBe('rg')
})

test('a video that cannot be played explains itself and keeps the Animation', async ({ page }) => {
  await openPage(page)
  await supplyVideo(page, { format: 'mp4', framesPerSecond: 10, pictures: LONG })
  await expect(slider(page)).toBeVisible()
  await expect.poll(() => halves(page)).toBe('rr')

  const bytes = await makeTestVideo(page, { format: 'mp4', framesPerSecond: 2, pictures: [[G, G], [B, B]] })
  const unknownCodec = Buffer.from(bytes.toString('latin1').replaceAll('avc1', 'zzz1'), 'latin1')
  await supply(page, 'unknown.mp4', 'video/mp4', unknownCodec)
  await expect(page.getByRole('alert')).toContainText('This browser cannot play that kind of video')

  await supply(page, 'broken.webm', 'video/webm', new TextEncoder().encode('no video in here'))
  await expect(page.getByRole('alert')).toContainText('That video could not be read')
  expect(await halves(page)).toBe('rr')
  await expect(slider(page), 'the start still belongs to the Animation shown').toBeVisible()

  await slider(page).fill('6000')
  await expect.poll(() => halves(page)).toBe('gg')
  await expect(page.getByRole('alert')).toBeHidden()
})
