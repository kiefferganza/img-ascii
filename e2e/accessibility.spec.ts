import { expect, test, type Locator, type Page } from '@playwright/test'

// Hidden scrollbars would hide what one of these tests looks for.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })

const art = (page: Page) => page.getByRole('img', { name: 'ASCII animation' })
const button = (page: Page, name: string) => page.getByRole('button', { name })
const exportStatus = (page: Page) =>
  page.getByRole('region', { name: 'Export' }).getByRole('status')

async function openPage(page: Page) {
  await page.goto('/')
  // A canvas is 300 wide until the first ASCII Frame gives it its own size.
  await expect.poll(() => art(page).evaluate((c: HTMLCanvasElement) => c.width)).not.toBe(300)
  await expect(button(page, 'Export video')).toBeEnabled()
}

/** Replaces the export worker with one that reports only what a test tells it to. */
async function holdExports(page: Page) {
  await page.addInitScript(() => {
    window.Worker = class extends EventTarget {
      onmessage: ((event: MessageEvent) => void) | null = null
      postMessage(request: { type?: string }) {
        const answer = (data: unknown) => this.onmessage?.(new MessageEvent('message', { data }))
        if (request.type === 'findCodec') setTimeout(() => answer({ type: 'done', result: 'avc' }))
        else window.addEventListener('reply', (event) => answer((event as CustomEvent).detail))
      }
      terminate() {
        this.onmessage = null
      }
    } as unknown as typeof Worker
  })
}

const report = (page: Page, progress: number) =>
  page.evaluate((progress) => {
    window.dispatchEvent(new CustomEvent('reply', { detail: { type: 'progress', progress } }))
  }, progress)

const finish = (page: Page) =>
  page.evaluate(() => {
    const detail = { type: 'done', result: new Blob(['x']) }
    window.dispatchEvent(new CustomEvent('reply', { detail }))
  })

for (const kind of ['video', 'GIF']) {
  test(`keyboard focus survives exporting a ${kind}`, async ({ page }) => {
    await holdExports(page)
    await openPage(page)
    const start = button(page, `Export ${kind}`)
    const cancel = button(page, 'Cancel')

    await start.focus()
    await page.keyboard.press('Enter')
    await expect(cancel).toBeVisible()
    await expect(start).toBeDisabled()
    await expect(start).toBeFocused()

    await finish(page)
    await expect(cancel).toBeHidden()
    await expect(start).toBeFocused()

    await page.keyboard.press('Enter')
    await cancel.focus()
    await page.keyboard.press('Enter')
    await expect(cancel).toBeHidden()
    await expect(start, 'after cancelling').toBeFocused()

    await page.keyboard.press('Enter')
    await cancel.focus()
    await finish(page)
    await expect(cancel).toBeHidden()
    await expect(start, 'after finishing while on Cancel').toBeFocused()

    await page.keyboard.press('Enter')
    await page.getByLabel('Speed').focus()
    await finish(page)
    await expect(cancel).toBeHidden()
    await expect(page.getByLabel('Speed'), 'focus elsewhere is left alone').toBeFocused()
  })
}

test('an export announces its start, its progress now and then, and its end', async ({ page }) => {
  await page.clock.install()
  await holdExports(page)
  await openPage(page)
  await button(page, 'Export GIF').click()
  await expect(exportStatus(page)).toHaveText('Exporting the GIF.')

  for (let i = 1; i <= 20; i++) await report(page, i / 100)
  await expect(page.getByText('20%', { exact: true })).toBeVisible()
  await expect(exportStatus(page), 'quick progress is not read out').toHaveText('Exporting the GIF.')

  await page.clock.runFor(6000)
  await report(page, 0.42)
  await expect(exportStatus(page)).toHaveText('Exporting the GIF: 42% done.')
  await report(page, 0.43)
  await expect(page.getByText('43%', { exact: true })).toBeVisible()
  await expect(exportStatus(page)).toHaveText('Exporting the GIF: 42% done.')

  await finish(page)
  await expect(exportStatus(page)).toHaveText('GIF exported.')

  await button(page, 'Export video').click()
  await expect(exportStatus(page)).toHaveText('Exporting the video.')
  await button(page, 'Cancel').click()
  await expect(exportStatus(page)).toHaveText('Export cancelled.')
})

test.describe('in a low window', () => {
  test.use({ viewport: { width: 1280, height: 600 } })

  test('Tab reaches every control, in view and with a visible focus ring', async ({ page }) => {
    await openPage(page)
    const reached: string[] = []
    for (;;) {
      await page.keyboard.press('Tab')
      const focused = await page.evaluate(() => {
        const element = document.activeElement
        if (!element || element === document.body) return null
        const holder = element.closest('label:has(:focus-visible)') ?? element
        const { outlineStyle, outlineWidth } = getComputedStyle(holder)
        const box = holder.getBoundingClientRect()
        return {
          name:
            element.getAttribute('aria-label') ??
            (element as HTMLInputElement).labels?.[0]?.textContent ??
            element.textContent,
          ring: outlineStyle === 'solid' && parseFloat(outlineWidth) >= 2,
          inView: box.top >= 0 && box.bottom <= window.innerHeight,
        }
      })
      if (!focused || reached.includes(focused.name!)) break
      expect(focused, focused.name!).toMatchObject({ ring: true, inView: true })
      reached.push(focused.name!)
    }
    // A group of radio buttons is one stop, and arrow keys move inside it.
    expect(reached.slice(0, 13)).toEqual([
      'Pause',
      'Ringed planet',
      'Choose an image, GIF or video',
      'Wave',
      'Speed',
      'Density',
      'Colour mode',
      'Background',
      'Classic ASCII',
      'Custom characters',
      'Copy as text',
      'Export video',
      'Export GIF',
    ])
    expect(reached).toHaveLength(17)
  })

  test('progress and messages come into view when they appear', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-write'])
    await page.setViewportSize({ width: 1280, height: 650 })
    await holdExports(page)
    await openPage(page)
    const panel = page.locator('.panel')
    await button(page, 'Copy as text').click()
    await expect(page.getByText('Copied as text.')).toBeInViewport({ ratio: 1 })

    await panel.evaluate((element) => element.scrollTo(0, 0))
    // Pressed without the mouse, because a test's click scrolls by itself.
    await button(page, 'Export GIF').evaluate((element: HTMLElement) => element.click())
    await expect(button(page, 'Cancel')).toBeInViewport({ ratio: 1 })
  })

  test('a scrollbar shows that there are more controls below', async ({ page }) => {
    await openPage(page)
    const panel = page.locator('.panel')
    const scrollbar = await panel.evaluate((element: HTMLElement) => {
      const border = parseFloat(getComputedStyle(element).borderLeftWidth)
      return element.offsetWidth - element.clientWidth - border
    })
    expect(scrollbar).toBeGreaterThan(4)
    await panel.hover({ position: { x: 10, y: 10 } })
    await page.mouse.wheel(0, 1000)
    await expect(button(page, 'Export GIF')).toBeInViewport({ ratio: 1 })
  })
})

/** The pixels of an element as the visitor sees it. */
async function pixelsOf(page: Page, element: Locator) {
  const shot = (await element.screenshot()).toString('base64')
  return page.evaluate(async (base64) => {
    const file = await (await fetch(`data:image/png;base64,${base64}`)).blob()
    const picture = await createImageBitmap(file)
    const context = new OffscreenCanvas(picture.width, picture.height).getContext('2d')!
    context.drawImage(picture, 0, 0)
    const { width, height, data } = context.getImageData(0, 0, picture.width, picture.height)
    return { width, height, data: Array.from(data) }
  }, shot)
}

async function colourAt(page: Page, element: Locator, x: number, y: number) {
  const { width, data } = await pixelsOf(page, element)
  const i = (Math.floor(y) * width + Math.floor(x)) * 4
  return `rgb(${data.slice(i, i + 3).join()})`
}

/** How many clearly different colours an element shows, which is one when it cannot be seen. */
async function coloursIn(page: Page, element: Locator) {
  const { data } = await pixelsOf(page, element)
  const seen = new Set<string>()
  for (let i = 0; i < data.length; i += 4) {
    seen.add(data.slice(i, i + 3).map((value) => value >> 6).join())
  }
  return seen.size
}

test('controls stand out from the page by at least 3 to 1', async ({ page }) => {
  await openPage(page)
  const speed = page.getByLabel('Speed')
  const { width, height } = (await speed.boundingBox())!
  const track = await colourAt(page, speed, width - 10, height / 2)
  const ratios = await page.evaluate((track) => {
    const luminance = (colour: string) => {
      const [red, green, blue] = colour.match(/[\d.]+/g)!.map((value) => {
        const share = Number(value) / 255
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue
    }
    const behind = luminance(getComputedStyle(document.documentElement).backgroundColor)
    const contrast = (colour: string) => (luminance(colour) + 0.05) / (behind + 0.05)
    const boxes =
      'button, select, input[type=text], input[type=color], .options label:not(:has(:checked))'
    return [
      ['slider track', contrast(track)] as const,
      ...Array.from(document.querySelectorAll(boxes), (element) => {
        const name = element.textContent || element.id || element.getAttribute('aria-label')!
        return [name, contrast(getComputedStyle(element).borderTopColor)] as const
      }),
    ]
  }, track)
  expect(ratios.length).toBeGreaterThan(14)
  for (const [name, ratio] of ratios) expect(ratio, name).toBeGreaterThanOrEqual(3)
})

for (const colorScheme of ['dark', 'light'] as const) {
  test.describe(`with forced ${colorScheme} colours`, () => {
    test.use({ colorScheme, contextOptions: { forcedColors: 'active' } })

    test('sliders, progress and chosen options can still be seen', async ({ page }) => {
      await holdExports(page)
      await openPage(page)
      expect(await coloursIn(page, page.getByLabel('Speed'))).toBeGreaterThan(1)
      const background = (text: string) =>
        page
          .locator('label', { hasText: text })
          .evaluate((label) => getComputedStyle(label).backgroundColor)
      expect(await background('Wave')).not.toBe(await background('Rain'))
      expect(await background('Classic ASCII')).not.toBe(await background('Binary'))
      const outline = (name: string) =>
        page
          .getByRole('radio', { name })
          .evaluate((radio) => getComputedStyle(radio.nextElementSibling!).outlineStyle)
      expect(await outline('Ringed planet')).toBe('solid')
      expect(await outline('Vase')).toBe('none')

      await button(page, 'Export GIF').click()
      await report(page, 0.5)
      expect(await coloursIn(page, page.getByRole('progressbar'))).toBeGreaterThan(1)
    })
  })
}

test.describe('on a phone 320 wide', () => {
  test.use({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true })

  test('fields are large enough not to zoom, and still show their text', async ({ page }) => {
    await openPage(page)
    const mode = page.getByLabel('Colour mode')
    await mode.selectOption('Single Colour')
    for (const field of [mode, page.getByLabel('Custom characters')]) {
      const size = await field.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))
      expect(size).toBeGreaterThanOrEqual(16)
    }
    const spare = await mode.evaluate((select: HTMLSelectElement) => {
      const style = getComputedStyle(select)
      const context = document.createElement('canvas').getContext('2d')!
      context.font = `${style.fontSize} ${style.fontFamily}`
      const room = select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      return room - context.measureText('Single Colour').width
    })
    expect(spare).toBeGreaterThanOrEqual(0)
  })
})

test('at 200% zoom nothing is lost or scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 })
  await openPage(page)
  await button(page, 'Export GIF').scrollIntoViewIfNeeded()
  await expect(button(page, 'Export GIF')).toBeInViewport({ ratio: 1 })
  expect(
    await page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement
      return scrollWidth - clientWidth
    }),
  ).toBe(0)
})

test('the art sharpens on a screen with other pixels, even without device pixel boxes', async ({
  page,
}) => {
  await page.addInitScript(() => {
    // Safari has no such box, so it reports no change when only the pixels differ.
    Reflect.deleteProperty(ResizeObserverEntry.prototype, 'devicePixelContentBoxSize')
    // Emulating another screen changes what these queries match, but does not send their event.
    const query = window.matchMedia
    window.matchMedia = (text) => {
      const list = query.call(window, text)
      if (text.includes('resolution')) {
        window.addEventListener('newscreen', () => {
          if (!list.matches) list.dispatchEvent(new Event('change'))
        })
      }
      return list
    }
  })
  await openPage(page)
  const pixelsPerCssPixel = () =>
    art(page).evaluate((c: HTMLCanvasElement) => c.width / c.getBoundingClientRect().width)
  const browser = await page.context().newCDPSession(page)
  for (const deviceScaleFactor of [2, 1, 3]) {
    await browser.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 720,
      deviceScaleFactor,
      mobile: false,
    })
    await page.evaluate(() => window.dispatchEvent(new Event('newscreen')))
    await expect.poll(pixelsPerCssPixel).toBeCloseTo(deviceScaleFactor, 1)
  }
})
