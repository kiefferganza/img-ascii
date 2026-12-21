import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { makeTestGif, type TestImage } from '../src/source/makeTestGif'
import { readGif } from './gif'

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
