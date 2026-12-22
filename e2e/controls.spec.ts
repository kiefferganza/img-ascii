import { expect, test, type Page } from '@playwright/test'

const art = (page: Page) => page.getByRole('img', { name: 'ASCII animation' })

const pixels = (page: Page) => art(page).evaluate((c: HTMLCanvasElement) => c.toDataURL())

/** Rows of characters. The canvas is as large as the screen allows, so its size does not show Density. */
const rows = (page: Page) =>
  art(page).evaluate((c: HTMLCanvasElement) =>
    Math.round(c.height / parseFloat(c.getContext('2d')!.font)),
  )

const cornerPixel = (page: Page) =>
  art(page).evaluate((c: HTMLCanvasElement) => [
    ...c.getContext('2d')!.getImageData(0, 0, 1, 1).data.slice(0, 3),
  ])

const sampleShown = (page: Page) =>
  expect.poll(() => art(page).evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(300)

/** Long enough for a running Animation to visibly move on. */
async function expectStill(page: Page) {
  const before = await pixels(page)
  await page.waitForTimeout(400)
  expect(await pixels(page)).toBe(before)
}

async function supplyStripes(page: Page) {
  const url = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 80
    const context = canvas.getContext('2d')!
    for (let x = 0; x < 80; x += 20) {
      context.fillStyle = '#ff0000'
      context.fillRect(x, 0, 10, 80)
    }
    return canvas.toDataURL('image/png')
  })
  await page.getByLabel('Image file').setInputFiles({
    name: 'stripes.png',
    mimeType: 'image/png',
    buffer: Buffer.from(url.split(',')[1], 'base64'),
  })
}

test('pause holds the ASCII Frame and play resumes', async ({ page }) => {
  await page.goto('/')
  await sampleShown(page)
  await page.getByRole('button', { name: 'Pause' }).press('Enter')
  await expectStill(page)

  const held = await pixels(page)
  await page.getByRole('button', { name: 'Play' }).press('Enter')
  await expect.poll(() => pixels(page)).not.toBe(held)
})

test('settings redraw a paused Animation and survive a new Source', async ({ page }) => {
  await page.goto('/')
  await sampleShown(page)
  await page.getByRole('button', { name: 'Pause' }).click()

  const original = await pixels(page)
  await page.getByLabel('Speed').fill('2')
  expect(await pixels(page), 'speed keeps the held ASCII Frame').toBe(original)

  const before = await rows(page)
  await page.getByLabel('Density').press('ArrowLeft')
  await expect.poll(() => pixels(page)).not.toBe(original)
  await page.getByLabel('Density').fill('40')
  await expect.poll(() => rows(page), 'the Sample is 4 by 3').toBe(18)
  expect(before).toBeGreaterThan(18)

  await page.getByLabel('Background').fill('#ffffff')
  await expect.poll(() => cornerPixel(page)).toEqual([255, 255, 255])

  await page.getByLabel('Colour mode').selectOption('Single Colour')
  await page.getByLabel('Character colour').fill('#0000ff')
  const inks = () =>
    art(page).evaluate((c: HTMLCanvasElement) => {
      const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
      const darkest = [255, 255, 255]
      for (let i = 0; i < data.length; i++) {
        if (i % 4 < 3) darkest[i % 4] = Math.min(darkest[i % 4], data[i])
      }
      return darkest
    })
  await expect.poll(async () => (await inks())[2], 'only blue on white').toBe(255)
  expect((await inks())[0]).toBeLessThan(60)

  const sample = await pixels(page)
  await supplyStripes(page)
  await expect.poll(() => pixels(page)).not.toBe(sample)
  expect(await rows(page), 'the stripes are square').toBe(24)
  expect((await inks())[2]).toBe(255)
  await expect(page.getByLabel('Speed')).toHaveValue('2')
  await expectStill(page)
})

test('speed changes a playing Animation', async ({ page }) => {
  // Time moves only when the test says so, because real animation ticks never line up twice.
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

  const playFor = async (ms: number, speed: string) => {
    await page.goto('/')
    await sampleShown(page)
    await page.getByLabel('Speed').fill(speed)
    await page.evaluate((detail) => {
      window.dispatchEvent(new CustomEvent('advance', { detail }))
    }, ms)
    return pixels(page)
  }
  const normal = await playFor(800, '1')
  expect(await playFor(400, '2')).toBe(normal)
  expect(await playFor(400, '1')).not.toBe(normal)
})

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('starts paused, and a new Source while paused starts complete', async ({ page }) => {
    await page.goto('/')
    await sampleShown(page)
    await expectStill(page)

    const sample = await pixels(page)
    await supplyStripes(page)
    await expect.poll(() => pixels(page)).not.toBe(sample)
    const complete = await pixels(page)

    await page.getByRole('button', { name: 'Play' }).click()
    await expect.poll(() => pixels(page)).not.toBe(complete)
    await page.getByRole('button', { name: 'Pause' }).click()
    expect(await pixels(page)).not.toBe(complete)

    await supplyStripes(page)
    await expect.poll(() => pixels(page)).toBe(complete)
  })
})
