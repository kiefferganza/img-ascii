import { expect, test, type Page } from '@playwright/test'

const canvasPixels = (page: Page) =>
  page
    .getByRole('img', { name: 'ASCII animation' })
    .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())

/** Share of the canvas that differs from the background. */
const inked = (page: Page) =>
  page.getByRole('img', { name: 'ASCII animation' }).evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    let count = 0
    for (let i = 0; i < data.length; i += 4) {
      if (Math.max(data[i], data[i + 1], data[i + 2]) > 60) count++
    }
    return count / (data.length / 4)
  })

test('choose each Effect, one at a time', async ({ page }) => {
  await page.goto('/')
  const effects = page.getByRole('group', { name: 'Effect' })
  await expect(effects.getByRole('radio', { name: 'Wave' })).toBeChecked()

  for (const name of ['Reveal', 'Shimmer', 'Rain', 'Wave']) {
    await effects.getByText(name, { exact: true }).click()
    await expect(effects.getByRole('radio', { name })).toBeChecked()
    await expect(effects.getByRole('radio', { checked: true })).toHaveCount(1)
    const before = await canvasPixels(page)
    await expect.poll(() => canvasPixels(page), `${name} moves`).not.toBe(before)
  }

  await effects.getByText('None', { exact: true }).click()
  await page.waitForTimeout(100)
  const still = await canvasPixels(page)
  await page.waitForTimeout(400)
  expect(await canvasPixels(page), 'no Effect stays still').toBe(still)
})

test('choosing an Effect starts it from its beginning', async ({ page }) => {
  await page.clock.install()
  await page.goto('/')
  await expect.poll(() => inked(page)).toBeGreaterThan(0.01)
  await page.clock.runFor(2500)
  const picture = await inked(page)

  await page.getByText('Reveal', { exact: true }).click()
  await page.clock.runFor(100)
  expect(await inked(page)).toBeLessThan(picture / 4)
})

test('Effects can be chosen by keyboard', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('radio', { name: 'Wave' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Shimmer' })).toBeChecked()
})

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  for (const effect of ['Reveal', 'Rain', 'Shimmer', 'Wave']) {
    test(`${effect} waits on a complete picture`, async ({ page }) => {
      await page.goto('/')
      const canvas = page.getByRole('img', { name: 'ASCII animation' })
      const pixels = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL())
      await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(300)
      const ink = () =>
        canvas.evaluate((c: HTMLCanvasElement) => {
          const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
          let lit = 0
          for (let i = 0; i < data.length; i += 4) if (data[i + 1] > 60) lit++
          return lit
        })
      await page.getByRole('radio', { name: 'None' }).check()
      const finished = await ink()
      await page.getByRole('radio', { name: effect }).check()
      await expect(page.getByRole('button', { name: 'Play' })).toBeVisible()
      const waiting = await pixels()
      expect(await ink()).toBeGreaterThan(finished * 0.8)
      await page.waitForTimeout(200)
      expect(await pixels()).toBe(waiting)
    })
  }
})
