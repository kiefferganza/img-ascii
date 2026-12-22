import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { readGif } from './gif'

const canvasPixels = (page: Page) =>
  page
    .getByRole('img', { name: 'ASCII animation' })
    .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())

/** A red image drawn by the browser, so the test needs no fixture file. */
async function redPng(page: Page): Promise<Buffer> {
  const url = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 80
    canvas.height = 40
    const context = canvas.getContext('2d')!
    context.fillStyle = '#ff0000'
    context.fillRect(0, 0, 80, 40)
    return canvas.toDataURL('image/png')
  })
  return Buffer.from(url.split(',')[1], 'base64')
}

test('supply an image, watch it become an Animation and export a GIF', async ({ page }) => {
  await page.goto('/')
  const sample = await canvasPixels(page)
  await expect.poll(() => canvasPixels(page), 'the Sample moves').not.toBe(sample)

  await page
    .getByLabel('Image file')
    .setInputFiles({ name: 'red.png', mimeType: 'image/png', buffer: await redPng(page) })

  const canvas = page.getByRole('img', { name: 'ASCII animation' })
  await expect
    .poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width / c.height), 'keeps proportions')
    .toBeCloseTo(2, 1)
  const [red, green, blue] = await canvas.evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
    const brightest = [0, 0, 0]
    for (let i = 0; i < data.length; i++) {
      if (i % 4 < 3) brightest[i % 4] = Math.max(brightest[i % 4], data[i])
    }
    return brightest
  })
  expect(red).toBeGreaterThan(200)
  expect(Math.max(green, blue)).toBeLessThan(40)

  const before = await canvasPixels(page)
  await expect.poll(() => canvasPixels(page), 'the new Source moves').not.toBe(before)

  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export GIF' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toBe('ascii-animation.gif')
  expect(readGif(await readFile(await download.path()))).toEqual({
    signature: 'GIF89a',
    width: 640,
    height: 320,
    frames: 60,
    duration: 400,
    repeat: 0,
  })
  await expect(page.getByRole('progressbar', { name: 'Export progress' })).toBeHidden()
})

test('an unreadable file explains itself and keeps the current Animation', async ({ page }) => {
  await page.goto('/')
  const canvas = page.getByRole('img', { name: 'ASCII animation' })
  const width = () => canvas.evaluate((c: HTMLCanvasElement) => c.width)
  await expect.poll(width).toBeGreaterThan(300)
  const before = await width()

  const input = page.getByLabel('Image file')
  await input.setInputFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('no') })
  await expect(page.getByRole('alert')).toContainText('could not be read')
  await input.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') })
  await expect(page.getByRole('alert')).toContainText('not supported')
  expect(await width()).toBe(before)
})

for (const type of ['image/webp', 'image/jpeg']) {
  test(`drop a ${type} anywhere on the page`, async ({ page }) => {
    await page.goto('/')
    await page.evaluate(async (type) => {
      const canvas = document.createElement('canvas')
      canvas.width = 30
      canvas.height = 90
      canvas.getContext('2d')!.fillRect(0, 0, 30, 90)
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type))
      const dataTransfer = new DataTransfer()
      dataTransfer.items.add(new File([blob!], 'dropped', { type }))
      window.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }))
    }, type)
    await expect
      .poll(() =>
        page
          .getByRole('img', { name: 'ASCII animation' })
          .evaluate((c: HTMLCanvasElement) => c.width / c.height),
      )
      .toBeCloseTo(1 / 3, 1)
  })
}
