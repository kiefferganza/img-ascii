import { expect, test, type Page } from '@playwright/test'

const art = (page: Page) => page.getByRole('img', { name: 'ASCII animation' })
const sample = (page: Page, name: string) => page.getByRole('radio', { name })
const pixels = (page: Page) => art(page).evaluate((c: HTMLCanvasElement) => c.toDataURL())

/** A canvas is transparent until the first ASCII Frame is drawn on it. */
const shown = (page: Page) =>
  expect
    .poll(() =>
      art(page).evaluate(
        (c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, 1, 1).data[3],
      ),
    )
    .toBe(255)

async function supplyImage(page: Page, width: number, height: number) {
  const url = await page.evaluate(
    ([width, height]) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')!
      context.fillStyle = '#ff8800'
      context.fillRect(0, 0, width, height)
      return canvas.toDataURL('image/png')
    },
    [width, height] as const,
  )
  await page.getByLabel('Image file').setInputFiles({
    name: 'solid.png',
    mimeType: 'image/png',
    buffer: Buffer.from(url.split(',')[1], 'base64'),
  })
}

/** How the canvas sits on the screen, next to the part of the page kept for it. */
const placement = (page: Page) =>
  art(page).evaluate((canvas: HTMLCanvasElement) => {
    const box = canvas.getBoundingClientRect()
    const stage = canvas.parentElement!.getBoundingClientRect()
    return {
      ratio: box.width / box.height,
      width: box.width,
      height: box.height,
      drawnRatio: canvas.width / canvas.height,
      pixelsPerCssPixel: canvas.width / box.width,
      inside:
        box.left >= stage.left &&
        box.top >= stage.top &&
        box.right <= stage.right &&
        box.bottom <= stage.bottom,
    }
  })

const pageScrolls = (page: Page) =>
  page.evaluate(() => {
    const { scrollWidth, clientWidth, scrollHeight, clientHeight } = document.documentElement
    return { sideways: scrollWidth > clientWidth, down: scrollHeight > clientHeight }
  })

test('each Sample can be chosen, moves, and starts with a fitting Effect', async ({ page }) => {
  await page.goto('/')
  await shown(page)
  await expect(sample(page, 'Ringed planet')).toBeChecked()

  for (const { name, shows, effect } of [
    { name: 'Van Gogh', shows: 'straw hat', effect: 'Wave' },
    { name: 'Galloping horse', shows: 'galloping horse', effect: 'None' },
    { name: 'Vase', shows: 'vase', effect: 'Wave' },
    { name: 'Red Fuji', shows: 'Mount Fuji', effect: 'Wave' },
    { name: 'Ringed planet', shows: 'orange rings', effect: 'Wave' },
  ]) {
    const before = await pixels(page)
    await sample(page, name).check()
    await expect(page.getByText('Opening the Sample…')).toBeHidden()
    await expect(sample(page, name)).toBeChecked()
    await expect(art(page)).toHaveAccessibleName(new RegExp(shows))
    await expect(page.getByRole('radio', { name: effect, exact: true })).toBeChecked()
    await expect.poll(() => pixels(page), `${name} replaces the last one`).not.toBe(before)
    const first = await pixels(page)
    await expect.poll(() => pixels(page), `${name} moves`).not.toBe(first)
  }
})

test('a supplied file clears the chosen Sample, and an unreadable one does not', async ({ page }) => {
  await page.goto('/')
  await shown(page)
  const samples = page.getByRole('group', { name: 'Samples' })
  await page
    .getByLabel('Image file')
    .setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') })
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(sample(page, 'Ringed planet')).toBeChecked()

  await supplyImage(page, 60, 60)
  await expect(samples.getByRole('radio', { checked: true })).toHaveCount(0)
  await sample(page, 'Ringed planet').check()
  await expect.poll(async () => (await placement(page)).ratio).toBeCloseTo(4 / 3, 1)
})

test('a Sample that fails to load explains itself and keeps the last one', async ({ page }) => {
  await page.route('**/vase.jpg', (route) =>
    route.request().url().includes('thumbnails') ? route.continue() : route.fulfill({ status: 404 }),
  )
  await page.goto('/')
  await shown(page)
  await sample(page, 'Vase').click()
  await expect(page.getByRole('alert')).toContainText('could not be loaded')
  await expect(sample(page, 'Ringed planet')).toBeChecked()
})

test('dragging a file over the page shows where it will go', async ({ page }) => {
  await page.goto('/')
  const drag = (type: string, withFile: boolean) =>
    page.evaluate(
      ([type, withFile]) => {
        const dataTransfer = new DataTransfer()
        if (withFile) dataTransfer.items.add(new File(['x'], 'a.png', { type: 'image/png' }))
        else dataTransfer.setData('text/plain', 'words')
        window.dispatchEvent(new DragEvent(type, { dataTransfer, bubbles: true, cancelable: true }))
      },
      [type, withFile] as const,
    )
  const invitation = page.getByText('Drop your file')
  await drag('dragover', false)
  await expect(invitation).toBeHidden()
  await drag('dragover', true)
  await expect(invitation).toBeVisible()
  await drag('dragleave', true)
  await expect(invitation).toBeHidden()
})

test.describe('on a laptop', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('every control is in view without scrolling', async ({ page }) => {
    await page.goto('/')
    await shown(page)
    await page.getByLabel('Colour mode').selectOption('Single Colour')
    const controls = page.locator('button, select, input:not([hidden])')
    expect(await controls.count()).toBeGreaterThan(20)
    for (const control of await controls.all()) await expect(control).toBeInViewport({ ratio: 1 })
    expect(await pageScrolls(page)).toEqual({ sideways: false, down: false })
    expect(
      await page.locator('.panel').evaluate((panel) => panel.scrollHeight > panel.clientHeight),
    ).toBe(false)
  })

  test('messages and progress move nothing', async ({ page }) => {
    await page.addInitScript(() => {
      const post = Worker.prototype.postMessage
      Worker.prototype.postMessage = function (request) {
        post.call(this, { ...request, settings: { ...request.settings, speed: 0.1 } })
      }
    })
    await page.goto('/')
    await shown(page)
    const places = () =>
      page.evaluate(() =>
        ['.stage', '.effects', '.controls', '.character-set', '.output', 'footer'].map((part) => {
          const { top, height } = document.querySelector(part)!.getBoundingClientRect()
          return { part, top, height }
        }),
      )
    const before = await places()
    await page
      .getByLabel('Image file')
      .setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') })
    await expect(page.getByRole('alert')).toBeVisible()
    await page.getByRole('button', { name: 'Export GIF' }).click()
    await expect(page.getByRole('progressbar')).toBeVisible()
    expect(await places()).toEqual(before)
  })

  for (const [shape, width, height] of [
    ['tall', 100, 400],
    ['wide', 400, 100],
    ['square', 200, 200],
  ] as const) {
    test(`a ${shape} Source keeps its proportions and fits`, async ({ page }) => {
      await page.goto('/')
      await shown(page)
      await supplyImage(page, width, height)
      const wanted = width / height
      await expect
        .poll(async () => Math.abs((await placement(page)).ratio / wanted - 1))
        .toBeLessThan(0.02)
      const { drawnRatio, inside } = await placement(page)
      expect(Math.abs(drawnRatio / wanted - 1)).toBeLessThan(0.02)
      expect(inside).toBe(true)
      expect(await pageScrolls(page)).toEqual({ sideways: false, down: false })
    })
  }
})

test('the art fits again when the window changes size', async ({ page }) => {
  await page.goto('/')
  await shown(page)
  const { width } = await placement(page)
  await page.setViewportSize({ width: 1000, height: 600 })
  await expect.poll(async () => (await placement(page)).width).toBeLessThan(width)
  const after = await placement(page)
  expect(after.inside).toBe(true)
  expect(after.ratio).toBeCloseTo(4 / 3, 1)
  expect(after.pixelsPerCssPixel).toBeCloseTo(1, 2)
})

for (const width of [320, 375]) {
  test.describe(`on a phone ${width} wide`, () => {
    test.use({
      viewport: { width, height: 700 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    })

    test('nothing scrolls sideways, and controls suit a finger', async ({ page }) => {
      await page.goto('/')
      await shown(page)
      await page.getByLabel('Colour mode').selectOption('Single Colour')
      for (const name of ['Van Gogh', 'Red Fuji', 'Galloping horse']) {
        await sample(page, name).check()
        await expect(page.getByText('Opening the Sample…')).toBeHidden()
        expect((await pageScrolls(page)).sideways, name).toBe(false)
        expect((await placement(page)).inside, name).toBe(true)
      }
      for (const control of await page.locator('button, select, input:not([hidden])').all()) {
        const box = (await control.boundingBox())!
        expect(box.height).toBeGreaterThanOrEqual(44)
        expect(box.width).toBeGreaterThanOrEqual(44)
      }
    })

    test('starts with a lower Density, and keeps the one a visitor chooses', async ({ page }) => {
      await page.goto('/')
      await shown(page)
      const density = page.getByLabel('Density')
      expect(Number(await density.inputValue())).toBeLessThan(100)
      await density.fill('150')
      await sample(page, 'Vase').check()
      await page.setViewportSize({ width: 700, height: 400 })
      await expect(density).toHaveValue('150')
    })

    test('the art is sharp and no larger than the screen', async ({ page }) => {
      await page.goto('/')
      await shown(page)
      await page.getByLabel('Density').fill('200')
      const { pixelsPerCssPixel, width: shownWidth } = await placement(page)
      expect(pixelsPerCssPixel).toBeCloseTo(3, 2)
      expect(shownWidth).toBeLessThanOrEqual(width)
    })
  })
}

test('a large screen starts with a higher Density than a phone', async ({ page }) => {
  await page.goto('/')
  expect(Number(await page.getByLabel('Density').inputValue())).toBeGreaterThanOrEqual(100)
})
