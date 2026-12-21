import { expect, it, vi } from 'vitest'
import { createAnimation } from './animation'
import type { Effect } from './effects/effect'
import type { Settings, Source } from './types'

vi.mock('./effects', () => {
  const wave: Effect = { loopMs: 4000, completeAt: 0.75, apply: (grid) => grid }
  return { effects: { wave } }
})

const source: Source = {
  kind: 'still',
  picture: { width: 1, height: 1, data: new Uint8ClampedArray([255, 255, 255, 255]) },
}
const settings: Settings = {
  effect: 'wave',
  speed: 2,
  density: 1,
  characters: ['#'],
  colour: { mode: 'source' },
  background: '#000000',
}

it('reports when the picture is complete, scaled by speed', () => {
  expect(createAnimation(source, settings).completeAtMs).toBe(1500)
})

it('is complete from the start without an Effect', () => {
  expect(createAnimation(source, { ...settings, effect: 'none' }).completeAtMs).toBe(0)
})
