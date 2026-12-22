import { expect, test, type Page } from '@playwright/test'

const exportButton = (page: Page) => page.getByRole('button', { name: 'Export GIF' })
const progress = (page: Page) => page.getByRole('progressbar', { name: 'Export progress' })
const canvasPixels = (page: Page) =>
  page
    .getByRole('img', { name: 'ASCII animation' })
    .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())

test('cancelling an export stops the work and leaves the page as it was', async ({ page }) => {
  let downloads = 0
  page.on('download', () => downloads++)
  // A default loop exports too fast to cancel reliably, so this one is made ten times longer.
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (request) {
      post.call(this, { ...request, settings: { ...request.settings, speed: 0.1 } })
    }
  })
  await page.goto('/')
  await exportButton(page).click()
  await expect
    .poll(() => progress(page).evaluate((bar: HTMLProgressElement) => bar.value))
    .toBeGreaterThan(0)
  const during = await canvasPixels(page)
  await expect.poll(() => canvasPixels(page), 'the Animation keeps moving').not.toBe(during)

  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(progress(page)).toBeHidden()
  await expect.poll(() => page.workers().length, 'the work stops').toBe(0)
  await expect(page.getByRole('alert')).toBeHidden()
  await expect(exportButton(page)).toBeEnabled()
  const after = await canvasPixels(page)
  await expect.poll(() => canvasPixels(page), 'the Animation still moves').not.toBe(after)
  expect(downloads).toBe(0)
})

test('a failed export explains itself and can be tried again', async ({ page }) => {
  await page.goto('/')
  // The video check uses a worker too, so it has to be over before the next worker is broken.
  await expect(page.getByRole('button', { name: 'Export video' })).toBeEnabled()
  await page.evaluate(() => {
    const RealWorker = window.Worker
    window.Worker = class extends RealWorker {
      constructor() {
        super(URL.createObjectURL(new Blob(['throw new Error("broken")'])))
        window.Worker = RealWorker
      }
    }
  })
  await exportButton(page).click()
  await expect(page.getByRole('alert')).toContainText('The export did not finish')
  await expect(progress(page)).toBeHidden()
  const before = await canvasPixels(page)
  await expect.poll(() => canvasPixels(page), 'the Animation still moves').not.toBe(before)

  const download = page.waitForEvent('download')
  await exportButton(page).click()
  await expect(page.getByRole('alert')).toBeHidden()
  expect((await download).suggestedFilename()).toBe('ascii-animation.gif')
})
