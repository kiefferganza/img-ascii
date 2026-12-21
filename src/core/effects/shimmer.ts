import { BLANK, createGrid } from '../grid'
import type { Effect } from './effect'
import { random } from './random'
import { standoutColour, tintCell } from './tint'

const TURN = Math.PI * 2
const SWING = 0.13
/** Below this weight the swing shrinks, so empty-looking areas stay calm. */
const CALM_BELOW = 0.25
const MIN_CYCLES = 2
const MAX_CYCLES = 5
/** Higher values make each glint shorter and rarer. */
const GLINT_SHARPNESS = 12
const GLINT = 0.65

export const shimmer: Effect = {
  motionMs: 4000,
  holdMs: 0,
  apply(grid, progress) {
    const shimmering = createGrid(grid.columns, grid.rows)
    const tint = standoutColour(grid)
    for (let cell = 0; cell < grid.weights.length; cell++) {
      const weight = grid.weights[cell]
      if (weight === BLANK) continue
      // Whole cycles bring every cell back to where it began.
      const cycles = MIN_CYCLES + Math.floor(random(cell, 0) * (MAX_CYCLES - MIN_CYCLES + 1))
      const wave = Math.sin(TURN * (cycles * progress + random(cell, 1)))
      const swing = SWING * Math.min(1, weight / CALM_BELOW)
      shimmering.weights[cell] = Math.min(1, Math.max(0, weight + wave * swing))
      const glint = Math.max(0, wave) ** GLINT_SHARPNESS * GLINT * random(cell, 2)
      tintCell(grid, shimmering, cell, tint, glint * Math.min(1, weight / CALM_BELOW))
    }
    return shimmering
  },
}
