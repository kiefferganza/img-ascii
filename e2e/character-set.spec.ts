import { expect, test, type Page } from '@playwright/test'

const art = (page: Page) => page.getByRole('img', { name: 'ASCII animation' })
const customField = (page: Page) => page.getByLabel('Custom characters')

/** Supplies a white square, which shows only the heaviest character of any Character Set. */
async function openWhiteSquare(page: Page) {
  await page.goto('/')
  await expect.poll(() => art(page).evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(300)
  const url = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 80
    canvas.height = 80
    const context = canvas.getContext('2d')!
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, 80, 80)
    return canvas.toDataURL('image/png')
  })
  await page.getByLabel('Image file').setInputFiles({
    name: 'white.png',
    mimeType: 'image/png',
    buffer: Buffer.from(url.split(',')[1], 'base64'),
  })
  await expect.poll(() => ink(page), 'the white square is shown').toBeGreaterThan(0.2)
}

/** Share of the art covered by characters, and how red they are, from 0 to 1. */
async function paint(page: Page) {
  return art(page).evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    let lit = 0
    let red = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 100) lit++
      if (data[i] > 100 && data[i + 2] < 90) red++
    }
    const pixels = data.length / 4
    return { ink: lit / pixels, red: red / pixels }
  })
}

const ink = async (page: Page) => (await paint(page)).ink

test('each preset draws its own characters', async ({ page }) => {
  await openWhiteSquare(page)
  const pixels = () => art(page).evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  const drawn: string[] = []
  for (const [name, heaviest] of [
    ['Block shades', '█'],
    ['Binary', '0'],
    ['Minimal dots', '●'],
  ]) {
    await customField(page).fill(heaviest)
    await page.waitForTimeout(100)
    const expected = await pixels()
    await page.getByRole('radio', { name: 'Classic ASCII' }).check()
    await expect.poll(pixels, 'Classic ASCII looks different').not.toBe(expected)
    await page.getByRole('radio', { name }).check()
    await expect.poll(pixels, name).toBe(expected)
    drawn.push(expected)
  }
  expect(new Set(drawn).size).toBe(3)
})

test('typing changes the Animation, using the heaviest character for bright areas', async ({ page }) => {
  await openWhiteSquare(page)
  await customField(page).pressSequentially('█')
  await expect(page.getByRole('radio', { name: 'Custom' })).toBeChecked()
  await expect.poll(() => ink(page)).toBeGreaterThan(0.95)

  await customField(page).pressSequentially('.')
  await page.waitForTimeout(200)
  expect(await ink(page), 'typing order does not matter').toBeGreaterThan(0.95)

  await customField(page).fill('.')
  await expect.poll(() => ink(page)).toBeLessThan(0.1)
})

test('the last Character Set stays while nothing usable is typed', async ({ page }) => {
  await openWhiteSquare(page)
  await customField(page).fill('█')
  await expect.poll(() => ink(page)).toBeGreaterThan(0.95)
  for (const nothing of ['', '   ', '\u200b']) {
    await customField(page).fill(nothing)
    await expect(page.getByRole('group', { name: 'Character Set' }).getByRole('status')).toContainText('Type a visible character')
    await page.waitForTimeout(100)
    expect(await ink(page)).toBeGreaterThan(0.95)
  }
  await customField(page).fill('.')
  await expect(page.getByRole('group', { name: 'Character Set' }).getByRole('status')).toBeEmpty()
  await expect.poll(() => ink(page)).toBeLessThan(0.1)
})

test('an emoji is drawn whole', async ({ page }) => {
  await openWhiteSquare(page)
  await customField(page).fill('🟥')
  await expect.poll(async () => (await paint(page)).red).toBeGreaterThan(0.5)
})

test('works by keyboard alone', async ({ page }) => {
  await openWhiteSquare(page)
  await page.getByRole('radio', { name: 'Classic ASCII' }).focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('radio', { name: 'Block shades' })).toBeChecked()
  await expect.poll(() => ink(page)).toBeGreaterThan(0.95)
  await page.keyboard.press('Tab')
  await page.keyboard.type('.')
  await expect(customField(page)).toHaveValue('.')
  await expect.poll(() => ink(page)).toBeLessThan(0.1)
})
