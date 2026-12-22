import { expect, test, type Page } from '@playwright/test'

const COPIED = 'Copied as text.'
const BLOCKED = 'Your browser blocked copying. Allow clipboard access for this page, then try again.'

const copyButton = (page: Page) => page.getByRole('button', { name: 'Copy as text' })
const status = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text })

/** Records what the canvas shows at the moment of a click, read from its own drawing calls. */
async function recordScreenOnClick(page: Page) {
  await page.addInitScript(() => {
    let drawn: { text: string; x: number; y: number }[] = []
    let canvas: HTMLCanvasElement | null = null
    const { fillRect, fillText } = CanvasRenderingContext2D.prototype
    CanvasRenderingContext2D.prototype.fillRect = function (x, y, width, height) {
      drawn = []
      canvas = this.canvas
      fillRect.call(this, x, y, width, height)
    }
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y) {
      drawn.push({ text, x, y })
      fillText.call(this, text, x, y)
    }
    window.addEventListener(
      'click',
      () => {
        if (!canvas) return
        const columns = document.querySelector<HTMLInputElement>('#density')!.valueAsNumber
        const cellHeight = parseFloat(canvas.getContext('2d')!.font)
        const rows = Math.round(canvas.height / cellHeight)
        const lines: string[][] = Array.from({ length: rows }, () => [])
        for (const { text, x, y } of drawn) {
          lines[Math.floor(y / cellHeight)][Math.floor((x * columns) / canvas.width)] = text
        }
        const shown = lines.map((line) => Array.from(line, (character) => character ?? ' ').join(''))
        document.documentElement.dataset.shown = shown.join('\n')
      },
      { capture: true },
    )
  })
}

test('copy the ASCII Frame on screen as plain text', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await recordScreenOnClick(page)
  await page.goto('/')
  await copyButton(page).click()
  await expect(status(page, COPIED)).toBeVisible()

  const shown = await page.evaluate(() => document.documentElement.dataset.shown)
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toMatch(/\S/)
  expect(copied).toBe(shown)
  const types = await page.evaluate(async () =>
    (await navigator.clipboard.read()).flatMap((item) => item.types),
  )
  expect(types).toEqual(['text/plain'])

  await expect(status(page, COPIED), 'the message is brief').toHaveCount(0)
})

test('a blocked clipboard explains itself', async ({ page, context }) => {
  await page.goto('/')
  const browser = await context.newCDPSession(page)
  const { targetInfo } = await browser.send('Target.getTargetInfo')
  await browser.send('Browser.setPermission', {
    browserContextId: targetInfo.browserContextId,
    permission: { name: 'clipboard-write' },
    setting: 'denied',
  })
  await copyButton(page).click()
  await expect(status(page, BLOCKED)).toBeVisible()
})

test('a browser without clipboard access explains itself', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined }),
  )
  await page.goto('/')
  await copyButton(page).click()
  await expect(status(page, 'This browser cannot copy text from this page.')).toBeVisible()
})
