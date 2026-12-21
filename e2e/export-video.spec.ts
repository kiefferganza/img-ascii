import { readFile } from 'node:fs/promises'
import { expect, test, type Download, type Page } from '@playwright/test'

const videoButton = (page: Page) => page.getByRole('button', { name: 'Export video' })
const gifButton = (page: Page) => page.getByRole('button', { name: 'Export GIF' })
const progress = (page: Page) => page.getByRole('progressbar', { name: 'Export progress' })
const REASON = 'This browser cannot make a video of this Animation. Export a GIF instead.'

/** Runs a script inside the video worker before its own code, as `addInitScript` does for a page. */
async function addVideoWorkerScript(page: Page, script: string) {
  await page.route('**/video.worker-*.js', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, body: `${script};\n${await response.text()}` })
  })
}

/** Makes the browser report that it cannot encode codecs whose names start with one of these. */
const refuseCodecs = (page: Page, prefixes: string[]) =>
  addVideoWorkerScript(
    page,
    `const isConfigSupported = VideoEncoder.isConfigSupported.bind(VideoEncoder)
    VideoEncoder.isConfigSupported = async (config) =>
      ${JSON.stringify(prefixes)}.some((prefix) => config.codec.startsWith(prefix))
        ? { supported: false, config }
        : isConfigSupported(config)`,
  )

/** Supplies a solid image drawn by the browser, so the test needs no fixture file. */
async function supplyImage(page: Page, colour: string, width: number, height: number) {
  const url = await page.evaluate(
    ([colour, width, height]) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')!
      context.fillStyle = colour
      context.fillRect(0, 0, width, height)
      return canvas.toDataURL('image/png')
    },
    [colour, width, height] as const,
  )
  await page.getByLabel('Image file').setInputFiles({
    name: 'solid.png',
    mimeType: 'image/png',
    buffer: Buffer.from(url.split(',')[1], 'base64'),
  })
}

async function exportVideo(page: Page): Promise<Download> {
  await expect(videoButton(page)).toBeEnabled()
  const download = page.waitForEvent('download')
  await videoButton(page).click()
  return download
}

/** Plays a video to its end and reports what a viewer would see. */
async function watch(page: Page, download: Download, type: string) {
  const bytes = await readFile(await download.path())
  return page.evaluate(
    async ([base64, type]) => {
      const file = await (await fetch(`data:${type};base64,${base64}`)).blob()
      const video = document.createElement('video')
      video.muted = true
      video.src = URL.createObjectURL(file)
      const times = new Set<number>()
      const count = (_: number, frame: VideoFrameCallbackMetadata) => {
        times.add(frame.mediaTime)
        video.requestVideoFrameCallback(count)
      }
      video.requestVideoFrameCallback(count)
      await new Promise((resolve, reject) => {
        video.onended = resolve
        video.onerror = () => reject(new Error(video.error?.message))
        void video.play()
      })
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const context = canvas.getContext('2d')!
      context.drawImage(video, 0, 0)
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
      let brightest = [0, 0, 0]
      for (let i = 0; i < data.length; i += 4) {
        const pixel = [data[i], data[i + 1], data[i + 2]]
        if (Math.max(...pixel) > Math.max(...brightest)) brightest = pixel
      }
      return {
        width: video.videoWidth,
        height: video.videoHeight,
        duration: video.duration,
        shownFrames: times.size,
        corner: Array.from(data.subarray(0, 3)),
        brightest,
      }
    },
    [bytes.toString('base64'), type] as const,
  )
}

test('exports one loop as an MP4 that plays', async ({ page }) => {
  await page.goto('/')
  await supplyImage(page, '#ff0000', 100, 99)
  const canvas = page.getByRole('img', { name: 'ASCII animation' })
  await expect
    .poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width / c.height))
    .toBeCloseTo(1, 1)
  const download = await exportVideo(page)
  expect(download.suggestedFilename()).toBe('ascii-animation.mp4')

  const video = await watch(page, download, 'video/mp4')
  expect(video).toMatchObject({ width: 1080, height: 1070 })
  expect(video.duration).toBeCloseTo(4, 2)
  expect(video.shownFrames, 'it moves').toBeGreaterThan(30)
  const [red, green, blue] = video.brightest
  expect(red).toBeGreaterThan(150)
  expect(green).toBeLessThan(60)
  expect(blue).toBeLessThan(60)
  for (const channel of video.corner) expect(channel, 'dark background').toBeLessThan(40)
  await expect(progress(page)).toBeHidden()
})

test('gives the file the type its name promises', async ({ page }) => {
  await page.addInitScript(() => {
    const create = URL.createObjectURL
    URL.createObjectURL = (file: Blob) => {
      document.documentElement.dataset.fileType = file.type
      return create.call(URL, file)
    }
  })
  await page.goto('/')
  await exportVideo(page)
  await expect(page.locator('html')).toHaveAttribute('data-file-type', 'video/mp4')
})

for (const { codec, refused } of [
  { codec: 'VP9', refused: ['avc'] },
  { codec: 'VP8', refused: ['avc', 'vp09'] },
]) {
  test(`exports a WebM with ${codec} when better codecs are missing`, async ({ page }) => {
    await refuseCodecs(page, refused)
    await page.goto('/')
    const download = await exportVideo(page)
    expect(download.suggestedFilename()).toBe('ascii-animation.webm')
    const bytes = await readFile(await download.path())
    expect(bytes.includes(`V_${codec}`)).toBe(true)

    const video = await watch(page, download, 'video/webm')
    expect(video).toMatchObject({ width: 1080, height: 810 })
    expect(video.duration).toBeCloseTo(4, 1)
    expect(Math.max(...video.brightest)).toBeGreaterThan(150)
  })
}

test('says why when no video can be made, and still exports a GIF', async ({ page }) => {
  await refuseCodecs(page, [''])
  await page.goto('/')
  await expect(page.getByText(REASON)).toBeVisible()
  await expect(videoButton(page)).toBeDisabled()
  await expect(videoButton(page)).toHaveAccessibleDescription(REASON)

  const download = page.waitForEvent('download')
  await gifButton(page).click()
  expect((await download).suggestedFilename()).toBe('ascii-animation.gif')
})

test('gives no reason while support is still unknown', async ({ page }) => {
  await addVideoWorkerScript(
    page,
    'VideoEncoder.isConfigSupported = () => new Promise(() => {})',
  )
  await page.goto('/')
  await expect(gifButton(page)).toBeEnabled()
  await expect.poll(() => page.workers().length, 'the check is running').toBe(1)
  await expect(videoButton(page)).toBeDisabled()
  await expect(videoButton(page)).toHaveAccessibleDescription('')
  await expect(page.getByText(REASON)).toBeHidden()
})

test('checks again when the proportions change', async ({ page }) => {
  await addVideoWorkerScript(
    page,
    'VideoEncoder.isConfigSupported = async (config) => ({ supported: config.height === 810, config })',
  )
  await page.goto('/')
  await expect(videoButton(page)).toBeEnabled()
  await supplyImage(page, '#ff0000', 80, 40)
  await expect(page.getByText(REASON)).toBeVisible()
  await expect(videoButton(page)).toBeDisabled()
})

test('cancelling a video stops the work and downloads nothing', async ({ page }) => {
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
  await expect(videoButton(page)).toBeEnabled()
  await videoButton(page).click()
  await expect
    .poll(() => progress(page).evaluate((bar: HTMLProgressElement) => bar.value))
    .toBeGreaterThan(0)
  await expect(videoButton(page)).toBeDisabled()
  await expect(gifButton(page), 'one export at a time').toBeDisabled()

  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(progress(page)).toBeHidden()
  await expect.poll(() => page.workers().length, 'the work stops').toBe(0)
  await expect(page.getByRole('alert')).toBeHidden()
  await expect(videoButton(page)).toBeEnabled()
  expect(downloads).toBe(0)
})

test('an encoder that breaks midway shows the failure message', async ({ page }) => {
  await addVideoWorkerScript(
    page,
    'VideoEncoder.prototype.encode = () => { throw new Error("broken") }',
  )
  await page.goto('/')
  await expect(videoButton(page)).toBeEnabled()
  await videoButton(page).click()
  await expect(page.getByRole('alert')).toContainText('The export did not finish')
  await expect(progress(page)).toBeHidden()
  await expect(videoButton(page)).toBeEnabled()
})
