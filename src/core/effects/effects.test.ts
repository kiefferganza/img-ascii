import { describe, expect, it } from 'vitest'
import { createAnimation } from '../animation'
import type { Animation, AsciiFrame, EffectName, Settings, Source } from '../types'

const COLUMNS = 40
const ROWS = 24
const CLEAR_COLUMNS = 4

/** Grey stripes of differing brightness, with a transparent band down the left side. */
function stripes(): Source {
  const data = new Uint8ClampedArray(COLUMNS * COLUMNS * 4)
  for (let y = 0; y < COLUMNS; y++) {
    for (let x = 0; x < COLUMNS; x++) {
      const level = 70 + ((x + y) % 8) * 20
      data.set([level, level, level, x < CLEAR_COLUMNS ? 0 : 255], (y * COLUMNS + x) * 4)
    }
  }
  return { kind: 'still', picture: { width: COLUMNS, height: COLUMNS, data } }
}

function animate(effect: Settings['effect'], speed = 1): Animation {
  return createAnimation(stripes(), {
    effect,
    speed,
    density: COLUMNS,
    characters: [...' .:-=+*#%@'],
    colour: { mode: 'source' },
    background: '#000000',
  })
}

function differences(a: AsciiFrame, b: AsciiFrame): number {
  return a.characters.filter((character, i) => character !== b.characters[i]).length
}

const finished = animate('none').frameAt(0)

describe('loop length', () => {
  it.each([
    ['wave', 4000, 0],
    ['shimmer', 4000, 0],
    ['reveal', 5500, 3500],
    ['rain', 7000, 5000],
  ] as const)('%s lasts %i ms and is complete at %i ms', (effect, loopMs, completeAtMs) => {
    expect(animate(effect)).toMatchObject({ loopMs, completeAtMs })
    expect(animate(effect, 2)).toMatchObject({ loopMs: loopMs / 2, completeAtMs: completeAtMs / 2 })
  })
})

describe('no Effect', () => {
  it('is still and complete from the start', () => {
    const animation = animate('none')
    expect(animation.completeAtMs).toBe(0)
    for (const ms of [250, 999, 12345]) expect(animation.frameAt(ms)).toEqual(finished)
  })
})

describe.each<EffectName>(['wave', 'shimmer', 'reveal', 'rain'])('%s', (effect) => {
  it('returns the same ASCII Frame for the same inputs', () => {
    const animation = animate(effect)
    for (const ms of [0, 700, 1900, 3100]) {
      const first = animation.frameAt(ms)
      expect(animation.frameAt(ms)).toEqual(first)
      expect(animate(effect).frameAt(ms)).toEqual(first)
    }
  })

  it('moves', () => {
    const animation = animate(effect)
    expect(animation.frameAt(1500)).not.toEqual(animation.frameAt(1600))
  })
})

describe('Shimmer', () => {
  const animation = animate('shimmer')
  const ramp = ' .:-=+*#%@'

  it('changes no more across the loop seam than between any other two moments', () => {
    const steps = 120
    const moments = Array.from({ length: steps }, (_, i) =>
      animation.frameAt((i * animation.loopMs) / steps),
    )
    const inside = moments.slice(1).map((frame, i) => differences(moments[i], frame))
    const seam = differences(moments[steps - 1], moments[0])
    expect(seam).toBeGreaterThan(0)
    expect(seam).toBeLessThanOrEqual(Math.max(...inside))
  })

  it('swaps characters only for ones of similar visual weight', () => {
    for (let ms = 0; ms < animation.loopMs; ms += 130) {
      const steps = animation
        .frameAt(ms)
        .characters.map((character, i) =>
          Math.abs(ramp.indexOf(character) - ramp.indexOf(finished.characters[i])),
        )
      expect(Math.max(...steps)).toBeLessThanOrEqual(2)
    }
  })

  it('leaves transparent areas blank', () => {
    const { characters } = animation.frameAt(900)
    expect(characters.filter((_, i) => i % COLUMNS < CLEAR_COLUMNS).join('').trim()).toBe('')
  })
})

describe.each<EffectName>(['reveal', 'rain'])('%s completes the picture', (effect) => {
  const animation = animate(effect)
  const { loopMs, completeAtMs } = animation

  it('starts empty', () => {
    expect(animation.frameAt(0).characters.join('').trim()).toBe('')
  })

  it('gets steadily closer to the finished picture', () => {
    const remaining = Array.from({ length: 9 }, (_, i) =>
      differences(animation.frameAt((i * completeAtMs) / 8), finished),
    )
    const visible = (COLUMNS - CLEAR_COLUMNS) * ROWS
    expect(remaining[0]).toBe(visible)
    expect(remaining[4]).toBeGreaterThan(visible * 0.1)
    expect(remaining[4]).toBeLessThan(visible * 0.95)
    expect(remaining[7]).toBeGreaterThan(0)
    expect(remaining[8]).toBe(0)
    // Passing characters may match or cross a few cells by chance.
    for (let i = 1; i < remaining.length; i++) {
      expect(remaining[i]).toBeLessThanOrEqual(remaining[i - 1] + visible * 0.05)
    }
  })

  it('holds the finished picture exactly for 2 seconds, then restarts', () => {
    expect(loopMs - completeAtMs).toBe(2000)
    // The first moment allows for rounding by a caller that works in loop fractions.
    for (const ms of [completeAtMs - 1e-6, completeAtMs, completeAtMs + 1000, loopMs - 1]) {
      expect(animation.frameAt(ms)).toEqual(finished)
    }
    expect(animation.frameAt(loopMs)).toEqual(animation.frameAt(0))
  })

  it.each([0.3, 0.7, 1.1, 1.7, 3])('is complete at completeAtMs at speed %f', (speed) => {
    const scaled = animate(effect, speed)
    expect(scaled.frameAt(scaled.completeAtMs)).toEqual(finished)
  })
})

describe('Rain', () => {
  it('leads each falling column with the heaviest character', () => {
    const { characters } = animate('rain').frameAt(500)
    const falling = Array.from({ length: COLUMNS }, (_, column) =>
      characters.filter((_, i) => i % COLUMNS === column).join('').trimEnd(),
    ).filter((column) => column !== '')
    expect(falling.length).toBeGreaterThan(3)
    for (const column of falling) expect(column).toMatch(/@$/)
  })
})
